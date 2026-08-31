const BLOCKED_NAME_WORDS = [
    'admin',
    'moderator',
    'owner',
    'support',
    'staff',
    'fuck',
    'shit',
    'bitch',
    'cunt',
    'dick',
    'pussy',
    'slut',
    'whore',
    'nigger',
    'faggot',
    'porn',
    'sex',
    'xxx',
];

const ALLOWED_REACTIONS = new Set(['like', 'heart', 'laugh', 'fire']);

function normalizeDisplayName(value) {
    return String(value || '').trim().replace(/\s+/g, ' ');
}

function validateDisplayName(value) {
    const displayName = normalizeDisplayName(value);
    if (displayName.length < 3 || displayName.length > 24) {
        return { ok: false, error: 'Name must be 3 to 24 characters.' };
    }
    if (!/^[a-zA-Z0-9 ._-]+$/.test(displayName)) {
        return { ok: false, error: 'Name can only use letters, numbers, spaces, dots, underscores, and dashes.' };
    }

    const lowered = displayName.toLowerCase();
    if (BLOCKED_NAME_WORDS.some(word => lowered.includes(word))) {
        return { ok: false, error: 'Choose a different name.' };
    }

    return { ok: true, value: displayName };
}

function validateMessage(value) {
    const text = String(value || '').trim().replace(/\s+/g, ' ');
    if (!text) return { ok: false, error: 'Message is required.' };
    if (text.length > 300) return { ok: false, error: 'Message is too long.' };
    return { ok: true, value: text };
}

function validateReaction(value) {
    const reaction = String(value || '').trim().toLowerCase();
    if (!ALLOWED_REACTIONS.has(reaction)) {
        return { ok: false, error: 'Reaction is not allowed.' };
    }
    return { ok: true, value: reaction };
}

function validateMedia(value) {
    const media = value || {};
    const type = media.type === 'channel' || media.type === 'event' ? media.type : null;
    const id = String(media.id || '').trim();
    if (!type || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
        return { ok: false, error: 'Invalid media selection.' };
    }
    return { ok: true, value: { type, id } };
}

function validatePlaybackState(value) {
    const state = value || {};
    const position = Number(state.position);
    const liveEdge = state.liveEdge === null || state.liveEdge === undefined ? null : Number(state.liveEdge);
    const liveLatency = state.liveLatency === null || state.liveLatency === undefined ? null : Number(state.liveLatency);

    if (!Number.isFinite(position) || position < 0 || position > 24 * 60 * 60) {
        return { ok: false, error: 'Invalid playback position.' };
    }
    if (liveEdge !== null && (!Number.isFinite(liveEdge) || liveEdge < 0 || liveEdge > 24 * 60 * 60)) {
        return { ok: false, error: 'Invalid live edge.' };
    }
    if (liveLatency !== null && (!Number.isFinite(liveLatency) || liveLatency < 0 || liveLatency > 24 * 60 * 60)) {
        return { ok: false, error: 'Invalid live latency.' };
    }

    return {
        ok: true,
        value: {
            position,
            paused: Boolean(state.paused),
            liveEdge,
            liveLatency,
        },
    };
}

module.exports = {
    ALLOWED_REACTIONS,
    validateDisplayName,
    validateMessage,
    validateReaction,
    validateMedia,
    validatePlaybackState,
};
