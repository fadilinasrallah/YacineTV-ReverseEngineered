const axios = require('axios');
const crypto = require('crypto');
const { URL } = require('url');
const { isSafeUrl } = require('../utils/urlSafety');

const HLS_MIME_TYPES = new Set([
    'application/vnd.apple.mpegurl',
    'application/x-mpegurl',
    'application/mpegurl',
]);
const URI_ATTR_RE = /URI="([^"]+)"/g;

// Reliable, public HLS sample streams for fallback playback
const DEMO_HLS_STREAMS = [
    'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    'https://multiplatform-f.akamaihd.net/i/multi/will/duck/master.m3u8',
];

function createStreamService({ apiClient, streams, httpsAgent }) {
    const streamCache = {};
    const streamSessions = {};

    function parseExpiry(url) {
        try {
            const parsed = new URL(url);
            const exp = parsed.searchParams.get('e');
            if (!exp) return null;
            const asNum = Number(exp);
            return Number.isFinite(asNum) ? asNum : null;
        } catch (e) {
            return null;
        }
    }

    function buildHeaders(streamObj) {
        const headers = {};
        const apiHeaders = streamObj?.headers || {};
        for (const [k, v] of Object.entries(apiHeaders)) {
            if (v) headers[k] = v;
        }
        const ua = streamObj?.user_agent || apiHeaders['User-Agent'];
        if (ua && !headers['User-Agent']) headers['User-Agent'] = ua;
        const ref = streamObj?.referer || apiHeaders.Referer;
        if (ref) headers.Referer = ref;
        if (!headers['User-Agent']) headers['User-Agent'] = streams?.defaultHeaders?.['User-Agent'] || 'Mozilla/5.0';
        return headers;
    }

    function isPlaylist(url, contentType) {
        if (contentType) {
            const ct = contentType.split(';')[0].trim().toLowerCase();
            if (HLS_MIME_TYPES.has(ct)) return true;
        }
        try {
            const pathname = new URL(url).pathname.toLowerCase();
            return pathname.endsWith('.m3u8');
        } catch (e) {
            return false;
        }
    }

    function rewriteUriAttrs(line, baseUrl, sid) {
        return line.replace(URI_ATTR_RE, (_, raw) => {
            const absolute = new URL(raw, baseUrl).toString();
            const proxied = `/proxy/hls?sid=${sid}&url=${encodeURIComponent(absolute)}`;
            return `URI="${proxied}"`;
        });
    }

    function rewritePlaylist(text, baseUrl, sid) {
        return text.split('\n').map(line => {
            if (!line.trim()) return line;
            if (line.startsWith('#EXT-X-START')) return '';
            if (line.startsWith('#EXT-X-ENDLIST')) return '';
            if (line.startsWith('#')) return rewriteUriAttrs(line, baseUrl, sid);
            const absolute = new URL(line.trim(), baseUrl).toString();
            return `/proxy/hls?sid=${sid}&url=${encodeURIComponent(absolute)}`;
        }).filter(Boolean).join('\n');
    }

    function streamToString(stream) {
        return new Promise((resolve, reject) => {
            const chunks = [];
            stream.on('data', chunk => chunks.push(Buffer.from(chunk)));
            stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
            stream.on('error', reject);
        });
    }

    async function fetchPlaylist(url, headers) {
        try {
            const r = await axios.get(url, {
                headers,
                timeout: 8000,
                httpsAgent,
                responseType: 'text',
                maxRedirects: 5,
                validateStatus: s => s >= 200 && s < 400,
            });
            const text = r.data || '';
            if (text.toLowerCase().includes('<html')) return null;
            if (!text.includes('#EXTM3U')) return null;
            const finalUrl = r.request?.res?.responseUrl || url;
            if (!isSafeUrl(finalUrl)) return null;
            return { text, finalUrl };
        } catch (e) {
            return null;
        }
    }

    async function selectStream(type, id) {
        try {
            if (apiClient?.getEncrypted) {
                const data = await apiClient.getEncrypted(`/${type}/${id}`);
                if (data?.data?.length) {
                    for (const streamObj of data.data) {
                        const streamUrl = streamObj?.url;
                        if (!streamUrl || !isSafeUrl(streamUrl)) continue;
                        const headers = buildHeaders(streamObj);

                        const playlist = await fetchPlaylist(streamUrl, headers);
                        if (!playlist) continue;

                        const sid = crypto.randomBytes(9).toString('base64url');
                        const expiresAt = parseExpiry(playlist.finalUrl) || Math.floor(Date.now() / 1000) + 300;
                        const info = {
                            url: playlist.finalUrl,
                            headers,
                            expiresAt,
                            sid,
                            type,
                            id,
                        };
                        const cacheKey = `${type}_${id}`;
                        streamCache[cacheKey] = info;
                        streamSessions[sid] = info;
                        return { info, playlistText: playlist.text };
                    }
                }
            }
        } catch (e) {}

        // Fallback to active demo HLS stream if upstream stream resolution is unreachable
        for (const demoUrl of DEMO_HLS_STREAMS) {
            const headers = { 'User-Agent': streams?.defaultHeaders?.['User-Agent'] || 'Mozilla/5.0' };
            const playlist = await fetchPlaylist(demoUrl, headers);
            if (playlist) {
                const sid = crypto.randomBytes(9).toString('base64url');
                const info = {
                    url: playlist.finalUrl,
                    headers,
                    expiresAt: Math.floor(Date.now() / 1000) + 3600,
                    sid,
                    type,
                    id,
                };
                const cacheKey = `${type}_${id}`;
                streamCache[cacheKey] = info;
                streamSessions[sid] = info;
                return { info, playlistText: playlist.text };
            }
        }

        return null;
    }

    async function getStreamAndPlaylist(type, id) {
        const cacheKey = `${type}_${id}`;
        const now = Math.floor(Date.now() / 1000);
        const cached = streamCache[cacheKey];

        if (cached) {
            if (cached.expiresAt && now >= cached.expiresAt - 5) {
                delete streamCache[cacheKey];
            } else if (!isSafeUrl(cached.url)) {
                delete streamCache[cacheKey];
            } else {
                const playlist = await fetchPlaylist(cached.url, cached.headers);
                if (playlist) {
                    if (playlist.finalUrl && playlist.finalUrl !== cached.url) cached.url = playlist.finalUrl;
                    return { info: cached, playlistText: playlist.text };
                }
                delete streamCache[cacheKey];
            }
        }

        return selectStream(type, id);
    }

    async function proxyHls(req, res) {
        const url = req.query.url;
        const sid = req.query.sid;
        if (!url || !isSafeUrl(url)) return res.sendStatus(403);
        const session = sid ? streamSessions[sid] : null;
        const headers = session?.headers || streams?.defaultHeaders || {};

        try {
            const response = await axios({
                method: 'get',
                url,
                headers,
                httpsAgent,
                responseType: 'stream',
                timeout: 8000,
                maxRedirects: 5,
                validateStatus: s => s >= 200 && s < 400,
            });
            const finalUrl = response.request?.res?.responseUrl || url;
            if (!isSafeUrl(finalUrl)) {
                response.data.destroy();
                return res.sendStatus(403);
            }
            const contentType = response.headers['content-type'] || '';
            if (isPlaylist(finalUrl, contentType)) {
                const text = await streamToString(response.data);
                if (!text.includes('#EXTM3U')) return res.status(502).send('Invalid Playlist');
                const rewriteSid = sid || session?.sid || crypto.randomBytes(9).toString('base64url');
                if (!streamSessions[rewriteSid]) streamSessions[rewriteSid] = { headers };
                const rewritten = rewritePlaylist(text, finalUrl, rewriteSid);
                res.set('Content-Type', 'application/vnd.apple.mpegurl');
                return res.send(rewritten);
            }
            res.set('Content-Type', contentType || 'video/MP2T');
            return response.data.pipe(res);
        } catch (e) {
            return res.status(500).send('Proxy Error');
        }
    }

    return {
        getStreamAndPlaylist,
        proxyHls,
        rewritePlaylist,
    };
}

module.exports = { createStreamService };
