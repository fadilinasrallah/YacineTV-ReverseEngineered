const { createChatStore } = require('./store');
const { createChatRouter } = require('./router');
const { createChatSocketServer } = require('./socket');

function createChatFeature(context) {
    const store = createChatStore();

    return {
        router: createChatRouter({
            requireAuth: context.requireAuth,
            store,
            config: context.config,
        }),
        attachToServer(server) {
            return createChatSocketServer({
                server,
                config: context.config,
                store,
            });
        },
        store,
    };
}

module.exports = { createChatFeature };
