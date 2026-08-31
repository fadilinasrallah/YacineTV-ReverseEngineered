const express = require('express');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const { LOGIN_PAGE_HTML, MAIN_APP_HTML } = require('./views/pages');
const { createAuthMiddleware } = require('./middleware/auth');
const { globalLimiter } = require('./middleware/rateLimiters');
const { createApiClient } = require('./services/apiClient');
const { createStreamService } = require('./services/streamService');
const { createAuthRouter } = require('./routes/authRoutes');
const { createPageRouter } = require('./routes/pageRoutes');
const { createApiRouter } = require('./routes/apiRoutes');
const { createProxyRouter } = require('./routes/proxyRoutes');
const { registerFeatureModules } = require('./features');

function createApp(config) {
    const app = express();

    app.use(helmet({
        contentSecurityPolicy: false,
    }));
    app.use(cookieParser());
    app.use(express.json({ limit: '32kb' }));
    app.use(bodyParser.urlencoded({ extended: true }));
    app.set('trust proxy', 1);
    app.use(globalLimiter);

    const requireAuth = createAuthMiddleware({
        passKey: config.passKey,
        loginPageHtml: LOGIN_PAGE_HTML,
    });

    const apiClient = createApiClient(config);
    const streamService = createStreamService({
        ...config,
        apiClient,
    });

    const context = {
        config,
        requireAuth,
        apiClient,
        streamService,
    };

    app.use(createAuthRouter({ passKey: config.passKey }));
    app.use(createPageRouter({ requireAuth, mainAppHtml: MAIN_APP_HTML }));
    app.use('/api', createApiRouter({ requireAuth, apiClient }));
    app.use('/proxy', createProxyRouter({ requireAuth, streamService }));
    app.locals.features = registerFeatureModules(app, context);

    return app;
}

module.exports = { createApp };
