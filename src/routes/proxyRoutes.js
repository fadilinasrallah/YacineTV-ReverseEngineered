const express = require('express');
const { isSafeUrl } = require('../utils/urlSafety');

function createProxyRouter({ requireAuth, streamService }) {
    const router = express.Router();

    router.all('/:type/:id.m3u8', requireAuth, async (req, res) => {
        const result = await streamService.getStreamAndPlaylist(req.params.type, req.params.id);
        if (!result) return res.status(404).send('Stream Not Available');
        if (req.method === 'HEAD') {
            res.set('Content-Type', 'application/vnd.apple.mpegurl');
            return res.status(200).end();
        }

        const { info, playlistText } = result;
        if (!isSafeUrl(info.url)) return res.status(403).send('Unsafe Upstream URL');
        const rewritten = streamService.rewritePlaylist(playlistText, info.url, info.sid);
        res.set('Content-Type', 'application/vnd.apple.mpegurl');
        return res.send(rewritten);
    });

    router.get('/hls', requireAuth, streamService.proxyHls);
    router.get('/segment', requireAuth, async (req, res) => {
        if (req.query.sid) return streamService.proxyHls(req, res);
        return res.sendStatus(403);
    });

    return router;
}

module.exports = { createProxyRouter };
