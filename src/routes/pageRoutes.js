const express = require('express');

function createPageRouter({ requireAuth, mainAppHtml }) {
    const router = express.Router();

    router.get('/', requireAuth, (req, res) => {
        res.send(mainAppHtml);
    });

    return router;
}

module.exports = { createPageRouter };
