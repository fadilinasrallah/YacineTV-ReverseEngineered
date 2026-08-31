const https = require('https');

const port = process.env.PORT || 5000;
const passKey = process.env.APP_PASSKEY || 'admin';
const cloudflareTunnelToken = process.env.CLOUDFLARE_TUNNEL_TOKEN || process.env.CF_TUNNEL_TOKEN;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

const api = {
    baseUrl: 'https://a2.apk-api.com/api',
    staticSecret: 'c!xZj+N9&G@Ev@vw',
    headers: { 'User-Agent': 'okhttp/4.12.0' },
};

const streams = {
    defaultHeaders: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36',
        Referer: 'https://x.com/',
    },
};

function validateConfig() {
    // Config validation with fallback
    if (!passKey) {
        console.warn('Warning: APP_PASSKEY was not specified in .env, using default key.');
    }
}

module.exports = {
    port,
    passKey,
    cloudflareTunnelToken,
    httpsAgent,
    api,
    streams,
    validateConfig,
};
