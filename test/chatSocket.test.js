const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { io: createClient } = require('socket.io-client');
const { createApp } = require('../src/app');

const config = {
    passKey: 'test-pass',
    api: {
        baseUrl: 'https://example.invalid',
        staticSecret: 'secret',
        headers: {},
    },
    streams: {
        defaultHeaders: {
            'User-Agent': 'test',
            Referer: 'https://example.invalid/',
        },
    },
    httpsAgent: undefined,
};

function cookieHeader(jar) {
    return Object.entries(jar).map(([key, value]) => `${key}=${value}`).join('; ');
}

function storeSetCookie(jar, setCookie) {
    for (const raw of setCookie || []) {
        const [pair] = raw.split(';');
        const index = pair.indexOf('=');
        if (index !== -1) jar[pair.slice(0, index)] = pair.slice(index + 1);
    }
}

function request(port, jar, method, path, body) {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : '';
        const req = http.request({
            port,
            method,
            path,
            headers: {
                Cookie: cookieHeader(jar),
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
            },
        }, res => {
            let data = '';
            storeSetCookie(jar, res.headers['set-cookie']);
            res.on('data', chunk => { data += chunk; });
            res.on('end', () => {
                const parsed = data ? JSON.parse(data) : {};
                resolve({ status: res.statusCode, data: parsed });
            });
        });
        req.on('error', reject);
        req.end(payload);
    });
}

function once(socket, event) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${event}`)), 3000);
        socket.once(event, data => {
            clearTimeout(timer);
            resolve(data);
        });
    });
}

async function startServer() {
    const app = createApp(config);
    const server = http.createServer(app);
    app.locals.features.chat.attachToServer(server);
    await new Promise(resolve => server.listen(0, resolve));
    return { server, port: server.address().port };
}

test('socket rejects unauthenticated connections', async () => {
    const { server, port } = await startServer();
    const socket = createClient(`http://localhost:${port}`, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
    });

    const error = await once(socket, 'connect_error');
    assert.match(error.message, /Unauthorized/);
    socket.close();
    await new Promise(resolve => server.close(resolve));
});

test('host controls media sync and kicks members', async () => {
    const { server, port } = await startServer();
    const hostJar = { access_token: config.passKey };
    const guestJar = { access_token: config.passKey };

    const hostSession = await request(port, hostJar, 'GET', '/chat/session');
    const guestSession = await request(port, guestJar, 'GET', '/chat/session');
    assert.equal(hostSession.status, 200);
    assert.equal(guestSession.status, 200);
    assert.equal((await request(port, hostJar, 'POST', '/chat/name', { displayName: 'Host One' })).status, 200);
    assert.equal((await request(port, guestJar, 'POST', '/chat/name', { displayName: 'Guest One' })).status, 200);

    const created = await request(port, hostJar, 'POST', '/chat/rooms', {});
    assert.equal(created.status, 200);

    const host = createClient(`http://localhost:${port}`, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
        extraHeaders: { Cookie: cookieHeader(hostJar) },
    });
    const guest = createClient(`http://localhost:${port}`, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
        extraHeaders: { Cookie: cookieHeader(guestJar) },
    });

    await Promise.all([once(host, 'connect'), once(guest, 'connect')]);
    host.emit('room:join', { code: created.data.code });
    const hostSnapshot = await once(host, 'room:snapshot');
    assert.equal(hostSnapshot.members.length, 1);

    const validatedJoin = await request(port, guestJar, 'POST', '/chat/rooms/join', { code: created.data.code });
    assert.equal(validatedJoin.status, 200);

    const memberJoined = once(host, 'room:member-joined');
    guest.emit('room:join', { code: created.data.code });
    const [joinEvent, guestSnapshot] = await Promise.all([memberJoined, once(guest, 'room:snapshot')]);
    assert.equal(guestSnapshot.members.length, 2);
    assert.equal(joinEvent.room.members.length, 2);

    guest.emit('room:set-media', { media: { type: 'channel', id: '1' } });
    const guestError = await once(guest, 'room:error');
    assert.match(guestError.error, /Only the host/);

    host.emit('room:set-media', { media: { type: 'event', id: '55' } });
    const synced = await once(guest, 'room:media-changed');
    assert.deepEqual({ type: synced.media.type, id: synced.media.id }, { type: 'event', id: '55' });

    guest.emit('room:playback-sync', { state: { position: 1, paused: false } });
    const playbackError = await once(guest, 'room:error');
    assert.match(playbackError.error, /Only the host/);

    host.emit('room:playback-sync', { state: { position: 42, paused: false, liveEdge: 50, liveLatency: 8 } });
    const playbackState = await once(guest, 'room:playback-state');
    assert.equal(playbackState.playbackState.position, 42);
    assert.equal(playbackState.playbackState.paused, false);
    assert.equal(playbackState.playbackState.liveEdge, 50);
    assert.equal(playbackState.playbackState.liveLatency, 8);

    host.emit('room:transfer-host', { sessionId: guestSession.data.sessionId });
    const transferred = await once(guest, 'room:host-transferred');
    assert.equal(transferred.hostSessionId, guestSession.data.sessionId);

    guest.emit('room:transfer-host', { sessionId: hostSession.data.sessionId });
    await once(host, 'room:host-transferred');

    const guestSessionId = guestSession.data.sessionId;
    host.emit('room:kick', { sessionId: guestSessionId });
    const kicked = await once(guest, 'room:kicked');
    assert.equal(kicked.code, created.data.code);

    const rejoin = await request(port, guestJar, 'POST', '/chat/rooms/join', { code: created.data.code });
    assert.equal(rejoin.status, 403);

    host.close();
    guest.close();
    await new Promise(resolve => server.close(resolve));
});

test('host can close a room for connected members', async () => {
    const { server, port } = await startServer();
    const hostJar = { access_token: config.passKey };
    const guestJar = { access_token: config.passKey };

    await request(port, hostJar, 'GET', '/chat/session');
    await request(port, guestJar, 'GET', '/chat/session');
    await request(port, hostJar, 'POST', '/chat/name', { displayName: 'Host Two' });
    await request(port, guestJar, 'POST', '/chat/name', { displayName: 'Guest Two' });
    const created = await request(port, hostJar, 'POST', '/chat/rooms', {});

    const host = createClient(`http://localhost:${port}`, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
        extraHeaders: { Cookie: cookieHeader(hostJar) },
    });
    const guest = createClient(`http://localhost:${port}`, {
        forceNew: true,
        transports: ['websocket'],
        reconnection: false,
        extraHeaders: { Cookie: cookieHeader(guestJar) },
    });

    await Promise.all([once(host, 'connect'), once(guest, 'connect')]);
    host.emit('room:join', { code: created.data.code });
    guest.emit('room:join', { code: created.data.code });
    await Promise.all([once(host, 'room:snapshot'), once(guest, 'room:snapshot')]);

    host.emit('room:close');
    const closed = await once(guest, 'room:closed');
    assert.equal(closed.code, created.data.code);
    assert.match(closed.message.text, /closed the room/);

    const rejoin = await request(port, guestJar, 'POST', '/chat/rooms/join', { code: created.data.code });
    assert.equal(rejoin.status, 404);

    host.close();
    guest.close();
    await new Promise(resolve => server.close(resolve));
});
