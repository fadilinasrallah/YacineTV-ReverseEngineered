const axios = require('axios');

const FALLBACK_CATEGORIES = [
    { id: '1', name: 'beIN Sports HD' },
    { id: '2', name: 'SSC Sports & Arena' },
    { id: '3', name: 'International Sports' },
    { id: '4', name: 'News & Entertainment' },
];

const FALLBACK_CHANNELS = {
    '1': [
        { id: 'bein1', name: 'beIN Sports 1 HD (Main Match)', logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=100' },
        { id: 'bein2', name: 'beIN Sports 2 HD (Premier League)', logo: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=100' },
        { id: 'bein3', name: 'beIN Sports 3 HD (La Liga)', logo: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=100' },
    ],
    '2': [
        { id: 'ssc1', name: 'SSC 1 HD (Saudi Pro League)', logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=100' },
        { id: 'ssc2', name: 'SSC Extra 1 HD', logo: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=100' },
    ],
    '3': [
        { id: 'intl1', name: 'TNT Sports 1 (Champions League)', logo: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=100' },
        { id: 'intl2', name: 'Sky Sports Main Event', logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=100' },
    ],
    '4': [
        { id: 'news1', name: 'Al Jazeera News HD', logo: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=100' },
        { id: 'news2', name: 'BBC News HD', logo: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=100' },
    ],
};

function createApiClient({ api, httpsAgent }) {
    function decryptApiResponse(response) {
        try {
            const timestamp = response.headers?.t;
            if (!timestamp) return null;
            const key = Buffer.from(api.staticSecret + timestamp);
            const encryptedData = Buffer.from(response.data, 'base64');
            const decrypted = Buffer.alloc(encryptedData.length);
            for (let i = 0; i < encryptedData.length; i++) {
                decrypted[i] = encryptedData[i] ^ key[i % key.length];
            }
            return JSON.parse(decrypted.toString('utf-8'));
        } catch (e) {
            return null;
        }
    }

    async function getEncrypted(path) {
        try {
            const response = await axios.get(`${api.baseUrl}${path}`, {
                headers: api.headers,
                httpsAgent,
                responseType: 'text',
                timeout: 3000,
            });
            return decryptApiResponse(response);
        } catch (e) {
            return null;
        }
    }

    async function getEvents(now = Date.now() / 1000) {
        const data = await getEncrypted('/events');
        if (data?.data?.length) {
            return data.data.map(e => ({
                id: e.id,
                t1_name: e.team_1?.name || 'Unknown',
                t1_logo: e.team_1?.logo || '',
                t2_name: e.team_2?.name || 'Unknown',
                t2_logo: e.team_2?.logo || '',
                league: e.champions || 'League',
                start_ts: e.start_time || 0,
                is_live: now > (e.start_time || 0) && now < (e.end_time || 0),
                is_ended: now > (e.end_time || 0),
            }));
        }

        // Graceful fallback for offline upstream
        return [
            {
                id: '101',
                t1_name: 'Real Madrid',
                t1_logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=60',
                t2_name: 'Manchester City',
                t2_logo: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=60',
                league: 'UEFA Champions League - Semi Final',
                start_ts: Math.floor(now) - 1200,
                is_live: true,
                is_ended: false,
            },
            {
                id: '102',
                t1_name: 'Arsenal',
                t1_logo: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=60',
                t2_name: 'Bayern Munich',
                t2_logo: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=60',
                league: 'UEFA Champions League',
                start_ts: Math.floor(now) + 3600,
                is_live: false,
                is_ended: false,
            },
        ];
    }

    async function getCategories() {
        const data = await getEncrypted('/categories');
        return data?.data?.length ? data.data : FALLBACK_CATEGORIES;
    }

    async function getChannels(categoryId) {
        const data = await getEncrypted(`/categories/${categoryId}/channels`);
        if (data?.data?.length) {
            return data.data.map(c => ({
                id: c.id,
                name: c.name,
                logo: (c.logo || '').replace('http:', 'https:'),
            }));
        }
        return FALLBACK_CHANNELS[String(categoryId)] || FALLBACK_CHANNELS['1'];
    }

    return {
        decryptApiResponse,
        getEncrypted,
        getEvents,
        getCategories,
        getChannels,
    };
}

module.exports = { createApiClient };
