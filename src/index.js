/**
 * YACINETV REVERSE-ENGINEERED
 * Engine: Express + HLS.js + Plyr + Socket.IO
 */

require('dotenv').config();

const http = require('http');
const config = require('./config');
const { createApp } = require('./app');

config.validateConfig();

const app = createApp(config);
const server = http.createServer(app);

if (app.locals.features?.chat) {
    app.locals.features.chat.attachToServer(server);
}

server.listen(config.port, () => {
    console.log(`YacineTV Engine running on http://localhost:${config.port}`);
});
