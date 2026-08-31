const crypto = require('crypto');

const CHAT_SESSION_COOKIE = 'chat_session';

function signSessionId(sessionId, secret) {
    return crypto
        .createHmac('sha256', String(secret || 'chat-session-secret'))
        .update(sessionId)
        .digest('base64url');
}

function encodeChatSessionCookie(sessionId, secret) {
    return `${sessionId}.${signSessionId(sessionId, secret)}`;
}

function decodeChatSessionCookie(value, secret) {
    const raw = String(value || '');
    const [sessionId, signature] = raw.split('.');
    if (!sessionId || !signature || !/^[a-zA-Z0-9_-]{24,}$/.test(sessionId)) return null;
    const expected = signSessionId(sessionId, secret);
    const left = Buffer.from(signature);
    const right = Buffer.from(expected);
    if (left.length !== right.length) return null;
    return crypto.timingSafeEqual(left, right) ? sessionId : null;
}

function createChatSessionMiddleware({ store, secret }) {
    return function ensureChatSession(req, res, next) {
        let sessionId = decodeChatSessionCookie(req.cookies[CHAT_SESSION_COOKIE], secret);
        if (!sessionId) {
            sessionId = crypto.randomBytes(24).toString('base64url');
            res.cookie(CHAT_SESSION_COOKIE, encodeChatSessionCookie(sessionId, secret), {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 30 * 24 * 60 * 60 * 1000,
            });
        }

        req.chatSessionId = sessionId;
        req.chatUser = store.ensureUser(sessionId);
        next();
    };
}

function parseCookies(header) {
    return String(header || '').split(';').reduce((cookies, part) => {
        const index = part.indexOf('=');
        if (index === -1) return cookies;
        const key = part.slice(0, index).trim();
        const value = part.slice(index + 1).trim();
        if (key) cookies[key] = decodeURIComponent(value);
        return cookies;
    }, {});
}

module.exports = {
    CHAT_SESSION_COOKIE,
    createChatSessionMiddleware,
    decodeChatSessionCookie,
    encodeChatSessionCookie,
    parseCookies,
};
