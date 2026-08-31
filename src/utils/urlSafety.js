const { URL } = require('url');

function isSafeUrl(targetUrl) {
    try {
        const parsed = new URL(targetUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return false;
        }

        let h = parsed.hostname.toLowerCase();
        if (h.startsWith('[') && h.endsWith(']')) {
            h = h.slice(1, -1);
        }

        if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '0.0.0.0' || h === '::') {
            return false;
        }

        if (h.startsWith('127.') || h.startsWith('192.168.') || h.startsWith('10.') || h.startsWith('169.254.')) {
            return false;
        }

        // 172.16.0.0/12 (172.16.* through 172.31.*)
        const match172 = h.match(/^172\.(\d+)\./);
        if (match172) {
            const secondOctet = Number(match172[1]);
            if (secondOctet >= 16 && secondOctet <= 31) {
                return false;
            }
        }

        return true;
    } catch (e) {
        return false;
    }
}

module.exports = { isSafeUrl };
