function createAuthMiddleware({ passKey, loginPageHtml }) {
    return function requireAuth(req, res, next) {
        if (req.cookies.access_token === passKey) return next();
        if (
            req.originalUrl.startsWith('/api/')
            || req.originalUrl.startsWith('/proxy/')
            || req.originalUrl.startsWith('/chat/')
        ) {
            return res.status(401).send('Unauthorized');
        }
        return res.send(loginPageHtml);
    };
}

module.exports = { createAuthMiddleware };
