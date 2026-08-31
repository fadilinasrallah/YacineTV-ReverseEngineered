const test = require('node:test');
const assert = require('node:assert/strict');
const { createChatStore } = require('../src/features/chat/store');
const {
    validateDisplayName,
    validateMessage,
    validateReaction,
    validateMedia,
    validatePlaybackState,
} = require('../src/features/chat/validation');

function namedStore() {
    const store = createChatStore();
    store.setDisplayName('host-session', 'Host One');
    store.setDisplayName('guest-session', 'Guest One');
    store.setDisplayName('third-session', 'Third One');
    return store;
}

test('creates and joins a room with host ownership', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');
    const joined = store.joinRoom(room.code, 'guest-session');
    const snapshot = store.snapshot(room.code, 'host-session');

    assert.equal(joined.added, true);
    assert.equal(snapshot.code, room.code);
    assert.equal(snapshot.hostSessionId, 'host-session');
    assert.equal(snapshot.members.length, 2);
    assert.equal(snapshot.members.find(member => member.sessionId === 'host-session').isHost, true);
});

test('rejects invalid room joins and banned users', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');

    assert.throws(() => store.joinRoom('NOPE-0000', 'guest-session'), /Room not found/);

    store.joinRoom(room.code, 'guest-session');
    store.kickMember(room.code, 'host-session', 'guest-session');
    assert.throws(() => store.joinRoom(room.code, 'guest-session'), /cannot rejoin/);
});

test('enforces host-only channel changes and kicks', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');
    store.joinRoom(room.code, 'guest-session');

    assert.throws(
        () => store.setMedia(room.code, 'guest-session', { type: 'channel', id: '12' }),
        /Only the host/
    );
    assert.throws(
        () => store.kickMember(room.code, 'guest-session', 'host-session'),
        /Only the host/
    );

    const media = store.setMedia(room.code, 'host-session', { type: 'event', id: '99' });
    assert.deepEqual({ type: media.type, id: media.id }, { type: 'event', id: '99' });

    assert.throws(
        () => store.setPlaybackState(room.code, 'guest-session', { position: 12, paused: false, liveEdge: null }),
        /Only the host/
    );
    const playback = store.setPlaybackState(room.code, 'host-session', { position: 12, paused: false, liveEdge: 30, liveLatency: 18 });
    assert.equal(playback.position, 12);
    assert.equal(playback.paused, false);
    assert.equal(playback.liveLatency, 18);
});

test('keeps host ownership after host leaves and deletes room when empty', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');
    store.joinRoom(room.code, 'guest-session');

    const hostLeft = store.leaveRoom(room.code, 'host-session');
    assert.equal(hostLeft.deleted, false);
    assert.equal(store.snapshot(room.code, 'guest-session').hostSessionId, 'host-session');

    const guestLeft = store.leaveRoom(room.code, 'guest-session');
    assert.equal(guestLeft.deleted, true);
    assert.equal(store.getRoom(room.code), null);
});

test('stores messages and allow-listed reactions only', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');
    store.joinRoom(room.code, 'guest-session');

    const message = store.addMessage(room.code, 'guest-session', 'hello room');
    const reacted = store.addReaction(room.code, 'host-session', message.id, 'like');

    assert.equal(reacted.reactions.like.length, 1);
    assert.equal(store.snapshot(room.code, 'host-session').messages.at(-1).text, 'hello room');
});

test('transfers host and closes room by host only', () => {
    const store = namedStore();
    const room = store.createRoom('host-session');
    store.joinRoom(room.code, 'guest-session');

    assert.throws(() => store.transferHost(room.code, 'guest-session', 'third-session'), /Only the host/);
    const transferred = store.transferHost(room.code, 'host-session', 'guest-session');
    assert.equal(transferred.room.hostSessionId, 'guest-session');
    assert.throws(() => store.closeRoom(room.code, 'host-session'), /Only the host/);
    const closed = store.closeRoom(room.code, 'guest-session');
    assert.equal(closed.code, room.code);
    assert.equal(store.getRoom(room.code), null);
});

test('validates names, messages, reactions, and media inputs', () => {
    assert.equal(validateDisplayName('Good_Name 12').ok, true);
    assert.equal(validateDisplayName('xx').ok, false);
    assert.equal(validateDisplayName('admin').ok, false);
    assert.equal(validateDisplayName('<script>').ok, false);

    assert.equal(validateMessage('hello').ok, true);
    assert.equal(validateMessage('').ok, false);
    assert.equal(validateMessage('x'.repeat(301)).ok, false);

    assert.equal(validateReaction('like').ok, true);
    assert.equal(validateReaction('custom').ok, false);

    assert.equal(validateMedia({ type: 'channel', id: '123' }).ok, true);
    assert.equal(validateMedia({ type: 'bad', id: '123' }).ok, false);
    assert.equal(validateMedia({ type: 'event', id: '../secret' }).ok, false);

    assert.equal(validatePlaybackState({ position: 12, paused: false, liveEdge: 20, liveLatency: 8 }).ok, true);
    assert.equal(validatePlaybackState({ position: -1, paused: false }).ok, false);
    assert.equal(validatePlaybackState({ position: 'bad', paused: false }).ok, false);
    assert.equal(validatePlaybackState({ position: 12, paused: false, liveLatency: -1 }).ok, false);
});
