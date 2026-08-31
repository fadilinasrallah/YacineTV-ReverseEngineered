const express = require('express');
const rateLimit = require('express-rate-limit');
const { createChatSessionMiddleware } = require('./session');
const { validateDisplayName } = require('./validation');

function errorPayload(error) {
    return { error: error.message || 'Request failed.' };
}

function createChatRouter({ requireAuth, store, config }) {
    const router = express.Router();
    const ensureChatSession = createChatSessionMiddleware({ store, secret: config.passKey });
    const roomCreateLimiter = rateLimit({
        windowMs: 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many room requests. Try again shortly.' },
    });
    const roomJoinLimiter = rateLimit({
        windowMs: 60 * 1000,
        max: 12,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many join attempts. Try again shortly.' },
    });

    router.use(requireAuth);
    router.use(ensureChatSession);

    router.get('/session', (req, res) => {
        res.json({
            sessionId: req.chatSessionId,
            displayName: req.chatUser.displayName,
            needsName: !req.chatUser.displayName,
        });
    });

    router.post('/name', (req, res) => {
        const validation = validateDisplayName(req.body?.displayName);
        if (!validation.ok) return res.status(400).json({ error: validation.error });

        const user = store.setDisplayName(req.chatSessionId, validation.value);
        return res.json({
            sessionId: req.chatSessionId,
            displayName: user.displayName,
            needsName: false,
        });
    });

    router.post('/rooms', roomCreateLimiter, (req, res) => {
        try {
            const room = store.createRoom(req.chatSessionId);
            return res.json({
                code: room.code,
                room: store.snapshot(room.code, req.chatSessionId),
            });
        } catch (error) {
            return res.status(400).json(errorPayload(error));
        }
    });

    router.post('/rooms/join', roomJoinLimiter, (req, res) => {
        try {
            const room = store.validateRoomEntry(req.body?.code, req.chatSessionId);
            return res.json({
                code: room.code,
                room: store.snapshot(room.code, req.chatSessionId),
            });
        } catch (error) {
            const status = error.code === 'ROOM_NOT_FOUND' ? 404 : 403;
            return res.status(status).json(errorPayload(error));
        }
    });

    return router;
}

module.exports = { createChatRouter };
