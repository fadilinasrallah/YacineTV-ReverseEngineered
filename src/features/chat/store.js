const crypto = require('crypto');

class ChatError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}

function createRoomCode(existingCodes) {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';

    do {
        let prefix = '';
        for (let i = 0; i < 4; i++) {
            prefix += letters[crypto.randomInt(0, letters.length)];
        }
        const suffix = String(crypto.randomInt(0, 10000)).padStart(4, '0');
        code = `${prefix}-${suffix}`;
    } while (existingCodes.has(code));

    return code;
}

function publicMember(user, room) {
    return {
        sessionId: user.sessionId,
        displayName: user.displayName,
        isHost: room.hostSessionId === user.sessionId,
    };
}

function publicMessage(message) {
    return {
        id: message.id,
        type: message.type || 'user',
        sessionId: message.sessionId,
        displayName: message.displayName,
        text: message.text,
        reactions: message.reactions,
        createdAt: message.createdAt,
    };
}

function createChatStore() {
    const users = new Map();
    const rooms = new Map();

    function pushMessage(room, message) {
        room.messages.push(message);
        if (room.messages.length > 100) room.messages.shift();
        return message;
    }

    function addSystemMessage(room, text) {
        return pushMessage(room, {
            id: crypto.randomBytes(10).toString('base64url'),
            type: 'system',
            sessionId: null,
            displayName: 'System',
            text,
            reactions: {},
            createdAt: Date.now(),
        });
    }

    function ensureUser(sessionId) {
        if (!sessionId) throw new ChatError('NO_SESSION', 'Missing chat session.');
        if (!users.has(sessionId)) {
            users.set(sessionId, {
                sessionId,
                displayName: '',
                createdAt: Date.now(),
                updatedAt: Date.now(),
            });
        }
        return users.get(sessionId);
    }

    function setDisplayName(sessionId, displayName) {
        const user = ensureUser(sessionId);
        user.displayName = displayName;
        user.updatedAt = Date.now();

        for (const room of rooms.values()) {
            const member = room.members.get(sessionId);
            if (member) member.displayName = displayName;
        }

        return user;
    }

    function requireNamedUser(sessionId) {
        const user = ensureUser(sessionId);
        if (!user.displayName) {
            throw new ChatError('NAME_REQUIRED', 'Set a display name first.');
        }
        return user;
    }

    function createRoom(hostSessionId) {
        const host = requireNamedUser(hostSessionId);
        const code = createRoomCode(rooms);
        const room = {
            code,
            hostSessionId,
            currentMedia: null,
            playbackState: null,
            members: new Map(),
            bans: new Set(),
            messages: [],
            createdAt: Date.now(),
        };
        room.members.set(hostSessionId, {
            sessionId: hostSessionId,
            displayName: host.displayName,
            joinedAt: Date.now(),
        });
        addSystemMessage(room, `${host.displayName} created the room.`);
        rooms.set(code, room);
        return room;
    }

    function getRoom(code) {
        return rooms.get(String(code || '').trim().toUpperCase()) || null;
    }

    function validateRoomEntry(code, sessionId) {
        const normalizedCode = String(code || '').trim().toUpperCase();
        const room = rooms.get(normalizedCode);
        if (!room) throw new ChatError('ROOM_NOT_FOUND', 'Room not found.');
        if (room.bans.has(sessionId)) throw new ChatError('BANNED', 'You cannot rejoin this room.');
        requireNamedUser(sessionId);
        return room;
    }

    function joinRoom(code, sessionId) {
        const room = validateRoomEntry(code, sessionId);
        const user = requireNamedUser(sessionId);
        const existed = room.members.has(sessionId);
        room.members.set(sessionId, {
            sessionId,
            displayName: user.displayName,
            joinedAt: existed ? room.members.get(sessionId).joinedAt : Date.now(),
        });
        if (!existed) addSystemMessage(room, `${user.displayName} joined.`);

        return { room, added: !existed };
    }

    function leaveRoom(code, sessionId) {
        const room = getRoom(code);
        if (!room) return { room: null, deleted: false, removed: false };

        const member = room.members.get(sessionId);
        const removed = room.members.delete(sessionId);
        if (removed && member) addSystemMessage(room, `${member.displayName} left.`);
        if (room.members.size === 0) {
            rooms.delete(room.code);
            return { room, deleted: true, removed };
        }

        return { room, deleted: false, removed };
    }

    function assertHost(room, sessionId) {
        if (!room || room.hostSessionId !== sessionId) {
            throw new ChatError('HOST_ONLY', 'Only the host can do that.');
        }
    }

    function setMedia(code, hostSessionId, media) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        room.currentMedia = {
            type: media.type,
            id: media.id,
            changedBy: hostSessionId,
            changedAt: Date.now(),
        };
        room.playbackState = null;
        const host = room.members.get(hostSessionId);
        addSystemMessage(room, `${host?.displayName || 'Host'} changed playback to ${media.type} #${media.id}.`);
        return room.currentMedia;
    }

    function setPlaybackState(code, hostSessionId, playbackState) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        if (!room.currentMedia) {
            throw new ChatError('NO_MEDIA', 'Choose a room channel first.');
        }

        room.playbackState = {
            position: playbackState.position,
            paused: playbackState.paused,
            liveEdge: playbackState.liveEdge,
            liveLatency: playbackState.liveLatency,
            updatedAt: Date.now(),
            changedBy: hostSessionId,
        };
        return room.playbackState;
    }

    function addHostSyncMessage(code, hostSessionId) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        const host = room.members.get(hostSessionId);
        return addSystemMessage(room, `${host?.displayName || 'Host'} synced playback.`);
    }

    function transferHost(code, hostSessionId, targetSessionId) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        if (hostSessionId === targetSessionId) {
            throw new ChatError('INVALID_TARGET', 'You already control this room.');
        }
        const target = room.members.get(targetSessionId);
        if (!target) throw new ChatError('INVALID_TARGET', 'Member not found.');
        const previous = room.members.get(hostSessionId);
        room.hostSessionId = targetSessionId;
        addSystemMessage(room, `${previous?.displayName || 'Host'} handed control to ${target.displayName}.`);
        return { room, target };
    }

    function closeRoom(code, hostSessionId) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        const host = room.members.get(hostSessionId);
        addSystemMessage(room, `${host?.displayName || 'Host'} closed the room.`);
        rooms.delete(room.code);
        return room;
    }

    function kickMember(code, hostSessionId, targetSessionId) {
        const room = getRoom(code);
        assertHost(room, hostSessionId);
        if (hostSessionId === targetSessionId) {
            throw new ChatError('INVALID_TARGET', 'The host cannot kick themselves.');
        }
        const member = room.members.get(targetSessionId);
        if (!member) throw new ChatError('INVALID_TARGET', 'Member not found.');

        room.bans.add(targetSessionId);
        room.members.delete(targetSessionId);
        addSystemMessage(room, `${member.displayName} was removed by the host.`);
        return { room, member };
    }

    function addMessage(code, sessionId, text) {
        const room = getRoom(code);
        if (!room || !room.members.has(sessionId)) {
            throw new ChatError('NOT_IN_ROOM', 'Join the room first.');
        }
        const member = room.members.get(sessionId);
        const message = {
            id: crypto.randomBytes(10).toString('base64url'),
            sessionId,
            displayName: member.displayName,
            text,
            reactions: {},
            createdAt: Date.now(),
        };
        return pushMessage(room, message);
    }

    function addReaction(code, sessionId, messageId, reaction) {
        const room = getRoom(code);
        if (!room || !room.members.has(sessionId)) {
            throw new ChatError('NOT_IN_ROOM', 'Join the room first.');
        }
        const message = room.messages.find(item => item.id === messageId);
        if (!message) throw new ChatError('MESSAGE_NOT_FOUND', 'Message not found.');

        if (!message.reactions[reaction]) message.reactions[reaction] = [];
        const list = message.reactions[reaction];
        if (!list.includes(sessionId)) list.push(sessionId);
        return message;
    }

    function snapshot(code, sessionId) {
        const room = getRoom(code);
        if (!room) throw new ChatError('ROOM_NOT_FOUND', 'Room not found.');
        return {
            code: room.code,
            isHost: room.hostSessionId === sessionId,
            hostSessionId: room.hostSessionId,
            hostOnline: room.members.has(room.hostSessionId),
            currentMedia: room.currentMedia,
            playbackState: room.playbackState,
            members: [...room.members.values()].map(member => publicMember(member, room)),
            messages: room.messages.map(publicMessage),
        };
    }

    return {
        users,
        rooms,
        ensureUser,
        setDisplayName,
        createRoom,
        getRoom,
        validateRoomEntry,
        joinRoom,
        leaveRoom,
        setMedia,
        setPlaybackState,
        addHostSyncMessage,
        transferHost,
        closeRoom,
        kickMember,
        addMessage,
        addReaction,
        snapshot,
    };
}

module.exports = {
    ChatError,
    createChatStore,
};
