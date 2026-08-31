const express = require('express');
const { loginLimiter } = require('../middleware/rateLimiters');

function createAuthRouter({ passKey }) {
    const router = express.Router();

    router.post('/login', loginLimiter, (req, res) => {
        const { passkey } = req.body;
        if (passkey === passKey) {
            res.cookie('access_token', passKey, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 30 * 24 * 60 * 60 * 1000,
            });
            return res.redirect('/');
        }

        return res.redirect('/?error=1');
    });

    router.get('/logout', (req, res) => {
        res.clearCookie('access_token');
        res.redirect('/');
    });

    return router;
}

module.exports = { createAuthRouter };
