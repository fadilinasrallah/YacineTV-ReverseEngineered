const test = require('node:test');
const assert = require('node:assert/strict');
const { isSafeUrl } = require('../src/utils/urlSafety');

test('validates safe public HTTP/HTTPS URLs and blocks loopback and private subnets', () => {
    assert.equal(isSafeUrl('https://example.com/live/index.m3u8'), true);
    assert.equal(isSafeUrl('http://cdn.stream.net/chunk.ts'), true);

    // SSRF Prevention: Private / loopback addresses
    assert.equal(isSafeUrl('http://localhost:5000/admin'), false);
    assert.equal(isSafeUrl('http://127.0.0.1:80/stream'), false);
    assert.equal(isSafeUrl('http://[::1]/secret'), false);
    assert.equal(isSafeUrl('http://192.168.1.1/stream'), false);
    assert.equal(isSafeUrl('http://10.0.0.5/stream'), false);
    assert.equal(isSafeUrl('http://172.16.0.1/stream'), false);

    // Non-HTTP protocols
    assert.equal(isSafeUrl('file:///etc/passwd'), false);
    assert.equal(isSafeUrl('javascript:alert(1)'), false);
    assert.equal(isSafeUrl('not a url'), false);
});
