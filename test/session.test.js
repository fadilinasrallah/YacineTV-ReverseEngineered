const test = require('node:test');
const assert = require('node:assert/strict');
const {
    encodeChatSessionCookie,
    decodeChatSessionCookie,
    parseCookies
} = require('../src/features/chat/session');

test('encodes, signs, and decodes HMAC-verified session cookies', () => {
    const secret = 'super-secure-secret';
    const sessionId = 'abcdef123456789012345678';
    const cookie = encodeChatSessionCookie(sessionId, secret);

    const decoded = decodeChatSessionCookie(cookie, secret);
    assert.equal(decoded, sessionId);

    // Tampered signature or session ID should be rejected
    const tampered = cookie.replace('abcdef', 'zzzzzz');
    assert.equal(decodeChatSessionCookie(tampered, secret), null);

    // Wrong secret should be rejected
    assert.equal(decodeChatSessionCookie(cookie, 'wrong-secret'), null);
});

test('parses cookie headers correctly', () => {
    const header = 'access_token=my-passkey; chat_session=sess123; user_pref=dark';
    const parsed = parseCookies(header);
    assert.equal(parsed.access_token, 'my-passkey');
    assert.equal(parsed.chat_session, 'sess123');
    assert.equal(parsed.user_pref, 'dark');
});
