const express = require('express');

function createApiRouter({ requireAuth, apiClient }) {
    const router = express.Router();
    const cache = { events: { data: [], ts: 0 } };

    router.get('/events', requireAuth, async (req, res) => {
        const now = Date.now() / 1000;
        if (cache.events.data.length > 0 && now - cache.events.ts < 300) {
            return res.json(cache.events.data);
        }

        try {
            const clean = await apiClient.getEvents(now);
            cache.events = { data: clean, ts: now };
            return res.json(clean);
        } catch (e) {
            return res.json([]);
        }
    });

    router.get('/categories', requireAuth, async (req, res) => {
        try {
            return res.json(await apiClient.getCategories());
        } catch (e) {
            return res.json([]);
        }
    });

    router.get('/channels/:cid', requireAuth, async (req, res) => {
        try {
            return res.json(await apiClient.getChannels(req.params.cid));
        } catch (e) {
            return res.json([]);
        }
    });

    return router;
}

module.exports = { createApiRouter };
