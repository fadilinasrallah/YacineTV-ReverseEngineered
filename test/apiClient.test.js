const test = require('node:test');
const assert = require('node:assert/strict');
const { createApiClient } = require('../src/services/apiClient');

test('decrypts XOR encrypted payload using key derived from timestamp header', () => {
    const staticSecret = 'test_secret_123';
    const client = createApiClient({ api: { staticSecret } });

    const timestamp = '1700000000';
    const key = Buffer.from(staticSecret + timestamp);
    const originalPayload = { status: 'success', data: [{ id: 1, name: 'BeIN Sports' }] };
    const originalBuffer = Buffer.from(JSON.stringify(originalPayload), 'utf-8');

    const encrypted = Buffer.alloc(originalBuffer.length);
    for (let i = 0; i < originalBuffer.length; i++) {
        encrypted[i] = originalBuffer[i] ^ key[i % key.length];
    }

    const mockResponse = {
        headers: { t: timestamp },
        data: encrypted.toString('base64'),
    };

    const decrypted = client.decryptApiResponse(mockResponse);
    assert.deepEqual(decrypted, originalPayload);
});

test('returns null when decryption fails or timestamp is missing', () => {
    const client = createApiClient({ api: { staticSecret: 'secret' } });
    assert.equal(client.decryptApiResponse({ headers: {}, data: 'dGVzdA==' }), null);
    assert.equal(client.decryptApiResponse({ headers: { t: '123' }, data: 'invalid-base64!' }), null);
});
