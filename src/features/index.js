const { createChatFeature } = require('./chat');

function registerFeatureModules(app, context) {
    const chat = createChatFeature(context);
    app.use('/chat', chat.router);

    return {
        chat,
    };
}

module.exports = { registerFeatureModules };
