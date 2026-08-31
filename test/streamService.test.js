const test = require('node:test');
const assert = require('node:assert/strict');
const { createStreamService } = require('../src/services/streamService');

test('rewrites HLS playlist manifest URLs through secure proxy', () => {
    const service = createStreamService({
        apiClient: {},
        streams: { defaultHeaders: {} },
    });

    const rawPlaylist = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:10
#EXT-X-MEDIA-SEQUENCE:0
#EXTINF:10.0,
segment0.ts
#EXTINF:10.0,
https://cdn.example.com/segment1.ts
#EXT-X-KEY:METHOD=AES-128,URI="key.key"
`;

    const baseUrl = 'https://stream.provider.com/live/playlist.m3u8';
    const sid = 'test-session-id';
    const rewritten = service.rewritePlaylist(rawPlaylist, baseUrl, sid);

    assert.match(rewritten, /#EXTINF:10.0/);
    assert.match(rewritten, /\/proxy\/hls\?sid=test-session-id&url=https%3A%2F%2Fstream.provider.com%2Flive%2Fsegment0.ts/);
    assert.match(rewritten, /\/proxy\/hls\?sid=test-session-id&url=https%3A%2F%2Fcdn.example.com%2Fsegment1.ts/);
    assert.match(rewritten, /URI="\/proxy\/hls\?sid=test-session-id&url=https%3A%2F%2Fstream.provider.com%2Flive%2Fkey.key"/);
});
