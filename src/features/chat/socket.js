const { Server } = require('socket.io');
const { parseCookies, CHAT_SESSION_COOKIE, decodeChatSessionCookie } = require('./session');
const {
    validateMessage,
    validateReaction,
    validateMedia,
    validatePlaybackState,
} = require('./validation');

function createRateGate({ windowMs, max }) {
    const hits = new Map();
    return function allow(key) {
        const now = Date.now();
        const list = (hits.get(key) || []).filter(ts => now - ts < windowMs);
        if (list.length >= max) {
            hits.set(key, list);
            return false;
        }
        list.push(now);
        hits.set(key, list);
        return true;
    };
}

function emitError(socket, message) {
    socket.emit('room:error', { error: message });
}

function createChatSocketServer({ server, config, store }) {
    const io = new Server(server);
    const socketIndex = new Map();
    const roomSockets = new Map();
    const allowMessage = createRateGate({ windowMs: 10 * 1000, max: 8 });
    const allowReaction = createRateGate({ windowMs: 10 * 1000, max: 20 });
    const allowPlaybackSync = createRateGate({ windowMs: 10 * 1000, max: 12 });

    function roomName(code) {
        return `chat:${code}`;
    }

    function ensureRoomSocketMap(code, sessionId) {
        if (!roomSockets.has(code)) roomSockets.set(code, new Map());
        const byUser = roomSockets.get(code);
        if (!byUser.has(sessionId)) byUser.set(sessionId, new Set());
        return byUser.get(sessionId);
    }

    function removeSocketFromRoom(socket, options = {}) {
        const entry = socketIndex.get(socket.id);
        if (!entry) return;

        socketIndex.delete(socket.id);
        socket.leave(roomName(entry.roomCode));

        const byUser = roomSockets.get(entry.roomCode);
        const sockets = byUser?.get(entry.sessionId);
        if (sockets) {
            sockets.delete(socket.id);
            if (sockets.size === 0) {
                byUser.delete(entry.sessionId);
                const result = options.skipStoreLeave
                    ? { room: store.getRoom(entry.roomCode), deleted: false, removed: true }
                    : store.leaveRoom(entry.roomCode, entry.sessionId);

                if (!options.suppressBroadcast && !result.deleted && result.room) {
                    socket.to(roomName(entry.roomCode)).emit('room:member-left', {
                        sessionId: entry.sessionId,
                        room: store.snapshot(entry.roomCode, socket.chatSessionId),
                    });
                    emitLatestSystemMessage(entry.roomCode, result.room);
                }
            }
            if (byUser.size === 0) roomSockets.delete(entry.roomCode);
        }
    }

    function kickSockets(roomCode, targetSessionId) {
        const byUser = roomSockets.get(roomCode);
        const sockets = byUser?.get(targetSessionId);
        if (!sockets) return;

        for (const socketId of [...sockets]) {
            const targetSocket = io.sockets.sockets.get(socketId);
            if (targetSocket) {
                targetSocket.emit('room:kicked', { code: roomCode });
                removeSocketFromRoom(targetSocket, { skipStoreLeave: true, suppressBroadcast: true });
            }
        }
        byUser.delete(targetSessionId);
    }

    function closeRoomSockets(roomCode, message) {
        const byUser = roomSockets.get(roomCode);
        if (!byUser) return;

        for (const sockets of byUser.values()) {
            for (const socketId of [...sockets]) {
                const targetSocket = io.sockets.sockets.get(socketId);
                if (targetSocket) {
                    targetSocket.emit('room:closed', { code: roomCode, message });
                    removeSocketFromRoom(targetSocket, { skipStoreLeave: true, suppressBroadcast: true });
                }
            }
        }
        roomSockets.delete(roomCode);
    }

    function latestSystemMessage(room) {
        for (let i = room.messages.length - 1; i >= 0; i--) {
            if (room.messages[i].type === 'system') return room.messages[i];
        }
        return null;
    }

    function emitLatestSystemMessage(roomCode, room) {
        const message = latestSystemMessage(room);
        if (message) io.to(roomName(roomCode)).emit('room:message', message);
    }

    io.use((socket, next) => {
        const cookies = parseCookies(socket.handshake.headers.cookie);
        if (cookies.access_token !== config.passKey) {
            return next(new Error('Unauthorized'));
        }

        const sessionId = decodeChatSessionCookie(cookies[CHAT_SESSION_COOKIE], config.passKey);
        const user = sessionId ? store.users.get(sessionId) : null;
        if (!sessionId || !user?.displayName) {
            return next(new Error('Chat session required'));
        }

        socket.chatSessionId = sessionId;
        socket.chatUser = user;
        return next();
    });

    io.on('connection', socket => {
        socket.join(`user:${socket.chatSessionId}`);

        socket.on('room:join', payload => {
            try {
                removeSocketFromRoom(socket);
                const result = store.joinRoom(payload?.code, socket.chatSessionId);
                socketIndex.set(socket.id, {
                    sessionId: socket.chatSessionId,
                    roomCode: result.room.code,
                });
                ensureRoomSocketMap(result.room.code, socket.chatSessionId).add(socket.id);
                socket.join(roomName(result.room.code));

                socket.emit('room:snapshot', store.snapshot(result.room.code, socket.chatSessionId));
                if (result.added) {
                    socket.to(roomName(result.room.code)).emit('room:member-joined', {
                        member: {
                            sessionId: socket.chatSessionId,
                            displayName: socket.chatUser.displayName,
                            isHost: result.room.hostSessionId === socket.chatSessionId,
                        },
                        room: store.snapshot(result.room.code, socket.chatSessionId),
                    });
                    emitLatestSystemMessage(result.room.code, result.room);
                }
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:leave', () => {
            removeSocketFromRoom(socket);
        });

        socket.on('room:set-media', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');

            const validation = validateMedia(payload?.media);
            if (!validation.ok) return emitError(socket, validation.error);

            try {
                const media = store.setMedia(entry.roomCode, socket.chatSessionId, validation.value);
                io.to(roomName(entry.roomCode)).emit('room:media-changed', {
                    media,
                    room: store.snapshot(entry.roomCode, socket.chatSessionId),
                });
                emitLatestSystemMessage(entry.roomCode, store.getRoom(entry.roomCode));
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:playback-sync', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');
            if (!allowPlaybackSync(`${socket.chatSessionId}:${entry.roomCode}`)) return;

            const validation = validatePlaybackState(payload?.state);
            if (!validation.ok) return emitError(socket, validation.error);

            try {
                const playbackState = store.setPlaybackState(entry.roomCode, socket.chatSessionId, validation.value);
                socket.to(roomName(entry.roomCode)).emit('room:playback-state', {
                    playbackState,
                    room: store.snapshot(entry.roomCode, socket.chatSessionId),
                });
                if (payload?.announce) {
                    const message = store.addHostSyncMessage(entry.roomCode, socket.chatSessionId);
                    io.to(roomName(entry.roomCode)).emit('room:message', message);
                }
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:kick', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');

            try {
                const targetSessionId = String(payload?.sessionId || '');
                store.kickMember(entry.roomCode, socket.chatSessionId, targetSessionId);
                kickSockets(entry.roomCode, targetSessionId);
                io.to(roomName(entry.roomCode)).emit('room:member-left', {
                    sessionId: targetSessionId,
                    room: store.snapshot(entry.roomCode, socket.chatSessionId),
                });
                emitLatestSystemMessage(entry.roomCode, store.getRoom(entry.roomCode));
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:transfer-host', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');

            try {
                const targetSessionId = String(payload?.sessionId || '');
                const result = store.transferHost(entry.roomCode, socket.chatSessionId, targetSessionId);
                io.to(roomName(entry.roomCode)).emit('room:host-transferred', {
                    hostSessionId: result.target.sessionId,
                    room: store.snapshot(entry.roomCode, result.target.sessionId),
                });
                emitLatestSystemMessage(entry.roomCode, result.room);
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:close', () => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');

            try {
                const room = store.closeRoom(entry.roomCode, socket.chatSessionId);
                closeRoomSockets(entry.roomCode, latestSystemMessage(room));
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:message', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');
            if (!allowMessage(`${socket.chatSessionId}:${entry.roomCode}`)) {
                return emitError(socket, 'Slow down before sending another message.');
            }

            const validation = validateMessage(payload?.text);
            if (!validation.ok) return emitError(socket, validation.error);

            try {
                const message = store.addMessage(entry.roomCode, socket.chatSessionId, validation.value);
                io.to(roomName(entry.roomCode)).emit('room:message', message);
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('room:reaction', payload => {
            const entry = socketIndex.get(socket.id);
            if (!entry) return emitError(socket, 'Join a room first.');
            if (!allowReaction(`${socket.chatSessionId}:${entry.roomCode}`)) {
                return emitError(socket, 'Slow down before reacting again.');
            }

            const validation = validateReaction(payload?.reaction);
            if (!validation.ok) return emitError(socket, validation.error);

            try {
                const message = store.addReaction(
                    entry.roomCode,
                    socket.chatSessionId,
                    String(payload?.messageId || ''),
                    validation.value
                );
                io.to(roomName(entry.roomCode)).emit('room:reaction', {
                    messageId: message.id,
                    reactions: message.reactions,
                });
            } catch (error) {
                emitError(socket, error.message);
            }
        });

        socket.on('disconnect', () => {
            removeSocketFromRoom(socket);
        });
    });

    return io;
}

module.exports = { createChatSocketServer };
