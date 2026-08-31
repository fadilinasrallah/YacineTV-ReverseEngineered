const LOGIN_PAGE_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <meta name="theme-color" content="#030305">
    <title>Nasro TV</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <style>
        :root { --bg: #030305; --card-bg: rgba(255, 255, 255, 0.03); --accent: #3b82f6; --border: rgba(255, 255, 255, 0.08); }
        body { background: var(--bg) radial-gradient(circle at 50% 0%, #1e1e24 0%, transparent 70%); color: #fff; font-family: 'Plus Jakarta Sans', sans-serif; display: flex; height: 100dvh; align-items: center; justify-content: center; margin: 0; }
        .login-container { width: 90%; max-width: 380px; background: var(--card-bg); backdrop-filter: blur(40px); border: 1px solid var(--border); padding: 3rem 2rem; border-radius: 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
        .brand-icon { font-size: 32px; margin-bottom: 1.5rem; background: linear-gradient(135deg, #fff 0%, #94a3b8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        input { width: 100%; padding: 16px; background: rgba(0,0,0,0.3); border: 1px solid var(--border); color: white; border-radius: 12px; box-sizing: border-box; outline: none; margin-bottom: 1.5rem; }
        input:focus { border-color: var(--accent); background: rgba(0,0,0,0.5); }
        button { width: 100%; padding: 16px; background: #fff; color: #000; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; }
        .error { background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); color: #fca5a5; padding: 12px; border-radius: 8px; margin-bottom: 20px; display: none; }
    </style>
</head>
<body>
    <div class="login-container">
        <i class="fas fa-tv brand-icon"></i>
        <h1 style="margin:0 0 10px 0;">Nasro TV</h1>
        <div id="error-msg" class="error">Invalid Access Key</div>
        <form action="/login" method="POST">
            <input type="password" name="passkey" placeholder="Enter Access Key" required autofocus>
            <button type="submit">Unlock</button>
        </form>
    </div>
    <script>if(window.location.search.includes('error=1')) document.getElementById('error-msg').style.display='block';</script>
</body>
</html>
`;

const MAIN_APP_HTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
    <meta name="theme-color" content="#050507">
    <title>Nasro TV</title>

    <link rel="stylesheet" href="https://cdn.plyr.io/3.7.8/plyr.css" />
    <script src="https://cdn.plyr.io/3.7.8/plyr.polyfilled.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js"></script>
    <script src="/socket.io/socket.io.js"></script>

    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg: #050507;
            --sidebar-bg: rgba(15, 15, 19, 0.95);
            --card-bg: #121216;
            --card-hover: #1c1c24;
            --accent: #3b82f6;
            --border: rgba(255, 255, 255, 0.08);
            --safe-top: env(safe-area-inset-top);
            --safe-bottom: env(safe-area-inset-bottom);
            --plyr-color-main: #3b82f6;
            --plyr-video-control-background-hover: transparent;
        }

        body {
            background-color: var(--bg);
            color: #ffffff;
            font-family: 'Plus Jakarta Sans', sans-serif;
            margin: 0; display: flex; height: 100dvh; overflow: hidden;
            -webkit-tap-highlight-color: transparent;
        }

        /* --- Sidebar --- */
        .sidebar {
            width: 340px;
            background: var(--sidebar-bg);
            backdrop-filter: blur(25px); -webkit-backdrop-filter: blur(25px);
            display: flex; flex-direction: column;
            border-right: 1px solid var(--border);
            z-index: 100; flex-shrink: 0;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            overflow: hidden;
            white-space: nowrap;
        }

        .sidebar.collapsed { width: 0; opacity: 0; border: none; }

        .brand-area { padding: calc(20px + var(--safe-top)) 20px 20px 20px; display: flex; justify-content: space-between; align-items: center; }
        .brand-text { font-size: 18px; font-weight: 700; letter-spacing: -0.5px; display: flex; gap: 10px; align-items: center;}
        .close-sidebar-btn { display: none; background: none; border: none; color: #fff; font-size: 20px; padding: 10px; }

        .nav-menu { padding: 0 15px; display: flex; flex-direction: column; gap: 5px; margin-bottom: 15px; }
        .nav-btn {
            background: transparent; border: none; color: #8b8b93;
            padding: 12px 16px; border-radius: 12px; cursor: pointer;
            font-weight: 600; font-size: 14px; text-align: left;
            display: flex; align-items: center; gap: 12px; font-family: inherit;
        }
        .nav-label { flex:1; }
        .nav-badge { min-width:18px; height:18px; border-radius:999px; background:#ef4444; color:#fff; font-size:10px; font-weight:800; display:none; align-items:center; justify-content:center; padding:0 5px; box-sizing:border-box; }
        .nav-badge.show { display:inline-flex; }
        .nav-btn.active { background: rgba(59, 130, 246, 0.15); color: var(--accent); }

        .sidebar-content { flex: 1; overflow-y: auto; padding: 0 15px calc(20px + var(--safe-bottom)) 15px; scrollbar-width: thin; scrollbar-color: #333 transparent; }

        .search-container { position: relative; margin-bottom: 20px; }
        .search-input { width: 100%; padding: 12px 12px 12px 40px; background: #000; border: 1px solid var(--border); border-radius: 12px; color: #fff; outline: none; font-family: inherit; font-size: 15px; box-sizing: border-box; }
        .search-icon { position: absolute; left: 14px; top: 13px; color: #555; font-size: 14px; }

        /* --- Main Area --- */
        .main-wrapper { flex: 1; display: flex; flex-direction: column; position: relative; background: #000; transition: all 0.3s ease; width: 100%; }

        .mobile-header { display: none; position: absolute; top: 0; left: 0; width: -webkit-fill-available; z-index: 60; padding: calc(10px + var(--safe-top)) 20px 10px 20px; background: linear-gradient(to bottom, rgba(0,0,0,0.8), transparent); pointer-events: none; }

        .desktop-toggle-btn { position: absolute; top: 20px; left: 20px; z-index: 80; background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1); color: #fff; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; }
        .desktop-toggle-btn:hover { background: rgba(255,255,255,0.2); }
        .mobile-menu-btn { pointer-events: auto; background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.1); color: #fff; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; }

        /* --- Video Container --- */
        .video-container { width: 100%; height: 100%; position: relative; display: flex; align-items: center; justify-content: center; background: #000; }
        video { width: 100%; height: 100%; outline: none; }

        /* --- PLYR CUSTOMIZATION --- */
        .plyr { width: 100%; height: 100%; font-family: 'Plus Jakarta Sans', sans-serif; --plyr-range-track-height: 4px; --plyr-range-thumb-height: 12px; --plyr-control-icon-size: 16px; }

        /* Glassmorphic Control Bar */
        .plyr__controls {
            background: rgba(0, 0, 0, 0.65) !important;
            backdrop-filter: blur(20px) !important; -webkit-backdrop-filter: blur(20px) !important;
            border-radius: 999px !important;
            width: 95% !important; max-width: 1000px;
            margin: 0 auto 20px auto !important;
            padding: 8px 16px !important;
            border: 1px solid rgba(255,255,255,0.08);
            gap: 15px;
            display: flex; align-items: center;
        }

        /* Buttons & Icons */
        .plyr__control { color: #ccc; transition: color 0.2s; padding: 8px; }
        .plyr__control:hover { background: transparent !important; color: #fff !important; }
        .plyr__control--overlaid { background: rgba(59, 130, 246, 0.9) !important; color: #fff; border-radius: 50%; padding: 25px; }

        /* Custom Elements inside Bar */
        .custom-control { display: flex; align-items: center; cursor: pointer; font-size: 13px; font-weight: 600; color: #eee; transition: 0.2s; white-space: nowrap; }
        .custom-control:hover { color: #fff; transform: scale(1.02); }

        /* Live Badge Logic */
        .live-badge { display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 20px; font-weight: 700; font-size: 12px; }

        /* State: LIVE (Red) */
        .live-badge.is-live { background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; cursor: default; }
        .live-dot { width: 6px; height: 6px; background: currentColor; border-radius: 50%; box-shadow: 0 0 6px currentColor; }

        /* State: BEHIND (White/Grey) */
        .live-badge.is-behind { background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.15); color: #e5e7eb; cursor: pointer; }
        .live-badge.is-behind .live-dot { background: #9ca3af; box-shadow: none; }
        .live-badge.is-behind:hover { background: rgba(255, 255, 255, 0.2); }

        /* Resolution Text */
        .quality-badge { font-size: 12px; color: #888; font-weight: 600; margin-left: 10px; pointer-events: none; }

        /* Overlays */
        .overlay-msg { position: absolute; inset: 0; background: #050507; display: flex; flex-direction: column; justify-content: center; align-items: center; z-index: 50; text-align: center; padding: 20px; }
        .status-banner { position: absolute; top: 20px; left: 50%; transform: translateX(-50%); background: rgba(10, 10, 12, 0.85); border: 1px solid rgba(255,255,255,0.08); color: #fff; padding: 8px 16px; border-radius: 12px; font-size: 13px; display: none; gap: 10px; align-items: center; z-index: 70; pointer-events: none; max-width: 90%; }
        .status-banner.show { display: inline-flex; }
        .status-dot { width: 8px; height: 8px; border-radius: 50%; background: #999; }
        .status-dot.ok { background: #22c55e; } .status-dot.warn { background: #f59e0b; } .status-dot.err { background: #ef4444; }
        .status-text { display:flex; align-items:center; gap:6px; min-width:0; white-space:normal; }
        .status-title { font-weight:800; white-space:nowrap; }
        .status-detail { color:#b8b8c0; min-width:0; overflow:hidden; text-overflow:ellipsis; }
        .status-detail:not(:empty)::before { content:"- "; color:#666; }
        .room-player-status { position:absolute; top:20px; right:20px; z-index:70; background:rgba(10,10,12,0.82); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:9px 12px; display:none; flex-direction:column; gap:2px; max-width:260px; pointer-events:none; }
        .room-player-status.show { display:flex; }
        .room-player-title { font-size:12px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .room-player-subtitle { font-size:11px; color:#999; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

        /* Cards */
        .card { display: flex; align-items: center; background: var(--card-bg); border: 1px solid var(--border); padding: 16px; border-radius: 16px; cursor: pointer; margin-bottom: 8px; position: relative; transition: 0.2s; }
        .card:hover { border-color: rgba(255,255,255,0.2); } .card:active { transform: scale(0.98); background: var(--card-hover); }
        .event-card { flex-direction: column; align-items: flex-start; gap: 12px; }
        .event-card.is-ended { --fade-opacity: 0.5; opacity: 0.5; }
        .matchup { display: flex; width: 100%; align-items: center; justify-content: space-between; }
        .event-meta { display:flex; justify-content:space-between; width:100%; gap:12px; font-size:11px; color:#888; font-weight:600; }
        .event-league { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .team-block { display: flex; align-items: center; gap: 10px; width: 42%; min-width: 0; }
        .team-block.right { flex-direction: row-reverse; text-align: right; }
        .team-logo { width: 35px; height: 35px; object-fit: contain; flex: 0 0 auto; }
        .team-name { font-size: 13px; font-weight: 600; line-height: 1.2; min-width:0; overflow:hidden; text-overflow:ellipsis; overflow-wrap:anywhere; }
        .vs-tag { font-size: 11px; font-weight: 800; color: #444; flex: 0 0 auto; padding: 0 6px; }
        .status-pill { padding: 4px 8px; border-radius: 6px; font-size: 10px; font-weight: 700; }
        .status-live { background: #ef4444; color: white; box-shadow: 0 0 10px rgba(239,68,68,0.4); }
        .status-time { background: rgba(255,255,255,0.1); color: #aaa; }

        /* Rooms */
        .room-panel { display:flex; flex-direction:column; gap:10px; min-width:0; white-space:normal; }
        .room-section { background: rgba(255,255,255,0.03); border:1px solid var(--border); border-radius:12px; padding:12px; }
        .room-label { font-size:11px; font-weight:700; color:#777; text-transform:uppercase; margin-bottom:8px; }
        .room-input { display:block; width:100%; padding:12px; background:#000; border:1px solid var(--border); border-radius:10px; color:#fff; outline:none; box-sizing:border-box; font-family:inherit; margin-bottom:8px; }
        .room-action { display:block; width:100%; padding:11px 12px; background:#fff; color:#000; border:none; border-radius:10px; font-weight:800; font-family:inherit; cursor:pointer; box-sizing:border-box; }
        .room-action:disabled { opacity:0.45; cursor:not-allowed; }
        .room-secondary { background:rgba(255,255,255,0.08); color:#fff; border:1px solid var(--border); }
        .room-danger { background:rgba(239,68,68,0.12); color:#fecaca; border:1px solid rgba(239,68,68,0.25); }
        .room-code { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:22px; font-weight:800; letter-spacing:1px; }
        .room-member { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.06); font-size:13px; }
        .room-member:last-child { border-bottom:none; }
        .room-host-pill { color:#93c5fd; font-size:10px; font-weight:800; margin-left:6px; }
        .room-chat { display:flex; flex-direction:column; gap:8px; max-height:260px; overflow:auto; padding-right:2px; }
        .room-chat-body { display:flex; flex-direction:column; gap:8px; }
        .room-composer { display:flex; gap:8px; align-items:center; }
        .room-composer .room-input { margin-bottom:0; flex:1 1 auto; min-width:0; }
        .room-composer .room-action { width:auto; flex:0 0 auto; padding-left:14px; padding-right:14px; }
        .room-message { background:rgba(0,0,0,0.25); border:1px solid rgba(255,255,255,0.06); border-radius:10px; padding:9px; white-space:normal; }
        .room-message.system { background:rgba(59,130,246,0.08); border-color:rgba(59,130,246,0.14); color:#bfdbfe; }
        .room-message-name { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:11px; color:#93c5fd; font-weight:800; margin-bottom:4px; }
        .room-message-time { color:#666; font-weight:700; flex:0 0 auto; }
        .room-message-text { font-size:13px; line-height:1.35; overflow-wrap:anywhere; }
        .room-reactions { display:flex; flex-wrap:wrap; gap:5px; margin-top:7px; }
        .room-reaction { border:1px solid rgba(255,255,255,0.08); background:rgba(255,255,255,0.05); color:#ddd; border-radius:999px; padding:4px 7px; font-size:11px; cursor:pointer; }
        .room-current { font-size:13px; color:#ccc; white-space:normal; overflow-wrap:anywhere; }
        .room-muted { color:#777; font-size:12px; line-height:1.4; white-space:normal; }
        .room-notice { background:rgba(59,130,246,0.10); border:1px solid rgba(59,130,246,0.18); color:#bfdbfe; border-radius:12px; padding:10px 12px; margin-bottom:10px; font-size:12px; line-height:1.4; white-space:normal; }
        .room-empty { padding:12px; color:#666; font-size:12px; text-align:center; white-space:normal; }
        .room-chat-toggle { display:none; margin-bottom:8px; }

        /* Mobile */
        /* --- Mobile Logic & Fixes --- */
        @media (max-width: 900px) {
            .desktop-toggle-btn { display: none; }

            /* Fix: High Z-Index for Header to ensure clickability */
            .mobile-header {
                display: flex;
                justify-content: space-between;
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                z-index: 2000; /* Above everything */
                pointer-events: none; /* Let clicks pass through gaps */
            }
            .mobile-menu-btn {
                pointer-events: auto; /* Re-enable clicks for button */
                margin-top: 10px; /* Safe spacing */
            }

            /* Fix: Sidebar fixed positioning and Z-Index */
            .sidebar {
                position: fixed;
                top: 0;
                left: 0;
                width: 85%; /* Leave a gap to see behind */
                max-width: 300px;
                height: 100vh; /* Full viewport height */
                transform: translateX(-100%);
                z-index: 3000; /* Topmost layer */
                box-shadow: 10px 0 50px rgba(0,0,0,0.8);
                transition: transform 0.3s ease-out;
            }
            .sidebar.open { transform: translateX(0); }

            .close-sidebar-btn { display: block; font-size: 22px; padding: 10px; }
            .logout-btn-mobile { display: none; }

            /* Player Adjustments */
            .plyr__controls { width: 92% !important; bottom: 15px !important; }
            .room-player-status { top:75px; right:14px; left:14px; max-width:none; }
            .room-chat-toggle { display:block; }
            .room-chat { max-height:42vh; }
            .room-chat-section.collapsed .room-chat { display:none; }
        }
        .fade-in { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from{opacity:0; transform:translateY(10px)} to{opacity:var(--fade-opacity, 1); transform:translateY(0)} }
    </style>
</head>
<body>
    <div class="mobile-header"><div class="mobile-menu-btn" onclick="toggleSidebar()"><i class="fas fa-bars"></i></div></div>

    <div class="sidebar" id="sidebar">
        <div class="brand-area"><div class="brand-text"><i class="fas fa-tv" style="color:var(--accent)"></i> NASRO TV</div><button class="close-sidebar-btn" onclick="toggleSidebar()"><i class="fas fa-times"></i></button></div>
        <div class="nav-menu">
            <button class="nav-btn active" onclick="switchTab('matches')" id="btn-matches"><i class="far fa-calendar-alt"></i><span class="nav-label">Matches</span></button>
            <button class="nav-btn" onclick="switchTab('channels')" id="btn-channels"><i class="fas fa-tv"></i><span class="nav-label">Channels</span></button>
            <button class="nav-btn" onclick="switchTab('rooms')" id="btn-rooms"><i class="fas fa-users"></i><span class="nav-label">Rooms</span><span id="rooms-unread" class="nav-badge"></span></button>
        </div>
        <div class="sidebar-content">
            <div class="search-container"><i class="fas fa-search search-icon"></i><input type="text" id="search" class="search-input" placeholder="Search..." onkeyup="filter()"></div>
            <div id="content-list"></div>
            <div style="margin-top: 20px; text-align: center; opacity: 0.5; font-size: 12px;"><a href="/logout" style="color: inherit; text-decoration: none;" class="desktop-only">Log Out</a></div>
        </div>
    </div>

    <div class="main-wrapper">
        <button class="desktop-toggle-btn" onclick="toggleDesktopSidebar()"><i class="fas fa-chevron-left" id="toggle-icon"></i></button>

        <div id="player-overlay" class="overlay-msg">
            <i class="fas fa-play-circle" style="font-size: 60px; color: #333; margin-bottom: 20px;"></i>
            <h3 style="margin:0; font-weight:500">Ready to Watch</h3>
            <p style="color:#666; font-size:14px; margin-top:5px">Select content from the menu</p>
        </div>

        <div class="video-container">
            <div id="room-player-status" class="room-player-status"><span id="room-player-title" class="room-player-title"></span><span id="room-player-subtitle" class="room-player-subtitle"></span></div>
            <div id="status-banner" class="status-banner"><span id="status-dot" class="status-dot"></span><span class="status-text"><span id="status-title" class="status-title"></span><span id="status-detail" class="status-detail"></span></span></div>
            <video id="player" playsinline controls crossorigin></video>
        </div>
    </div>

    <script>
        let state = { tab: 'matches', view: 'events', data: [] };
        let chatState = { session: null, socket: null, room: null, connection: 'offline', unread: 0, chatOpen: true };
        const overlay = document.getElementById('player-overlay');
        const statusBanner = document.getElementById('status-banner');
        const statusDot = document.getElementById('status-dot');
        const statusTitle = document.getElementById('status-title');
        const statusDetail = document.getElementById('status-detail');
        const roomPlayerStatus = document.getElementById('room-player-status');
        const roomPlayerTitle = document.getElementById('room-player-title');
        const roomPlayerSubtitle = document.getElementById('room-player-subtitle');
        const roomsUnread = document.getElementById('rooms-unread');
        const sidebar = document.getElementById('sidebar');

        let player = null;
        let hls = null;
        let lastPlay = null;
        let statusTimer = null;
        let playRequestId = 0;
        let playbackSyncTimer = null;
        let lastPlaybackSyncSent = 0;
        let applyingRemoteSync = false;
        let nameSaveTimer = null;
        const LIVE_EDGE_MARGIN_SECONDS = 1.5;
        const LIVE_EDGE_TOLERANCE_SECONDS = 12;
        const ROOM_SYNC_DRIFT_SECONDS = 4;
        const ROOM_SYNC_STRONG_DRIFT_SECONDS = 15;

        switchTab('matches');
        function toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) {
                sidebar.classList.toggle('open');
            }
        }
        function toggleDesktopSidebar() {
            sidebar.classList.toggle('collapsed');
            const icon = document.getElementById('toggle-icon');
            icon.className = sidebar.classList.contains('collapsed') ? 'fas fa-chevron-right' : 'fas fa-chevron-left';
        }

        function showStatus(kind, title, detail = '', timeoutMs = 0) {
            if (statusTimer) clearTimeout(statusTimer);
            statusDot.className = 'status-dot ' + kind;
            statusTitle.textContent = title || '';
            statusDetail.textContent = detail || '';
            statusBanner.classList.add('show');
            if (timeoutMs) statusTimer = setTimeout(() => {
                statusBanner.classList.remove('show');
                statusTimer = null;
            }, timeoutMs);
        }

        function updateRoomPlayerStatus() {
            if (!chatState.room) {
                roomPlayerStatus.classList.remove('show');
                roomPlayerTitle.textContent = '';
                roomPlayerSubtitle.textContent = '';
                updatePlaybackSyncTimer();
                return;
            }

            const members = chatState.room.members?.length || 0;
            const role = isRoomHost() ? 'Host' : 'Member';
            const connection = chatState.connection === 'connected' ? 'connected' : chatState.connection;
            const sync = chatState.room.playbackState && !isRoomHost() ? ' - synced' : '';
            roomPlayerTitle.textContent = 'Room ' + chatState.room.code + ' - ' + role;
            roomPlayerSubtitle.textContent = mediaLabel(chatState.room.currentMedia) + ' - ' + members + ' member' + (members === 1 ? '' : 's') + ' - ' + connection + sync;
            roomPlayerStatus.classList.add('show');
            updatePlaybackSyncTimer();
        }

        function updateUnreadBadge() {
            if (!roomsUnread) return;
            if (chatState.unread > 0) {
                roomsUnread.textContent = chatState.unread > 99 ? '99+' : String(chatState.unread);
                roomsUnread.classList.add('show');
            } else {
                roomsUnread.textContent = '';
                roomsUnread.classList.remove('show');
            }
        }

        function noteRoomActivity() {
            if (state.tab === 'rooms') return;
            chatState.unread += 1;
            updateUnreadBadge();
        }

        function rememberRoom(code) {
            if (code) localStorage.setItem('nasro:lastRoomCode', code);
        }

        function forgetRoom(code) {
            const current = localStorage.getItem('nasro:lastRoomCode');
            if (!code || current === code) localStorage.removeItem('nasro:lastRoomCode');
        }

        function lastRoomCode() {
            return localStorage.getItem('nasro:lastRoomCode') || '';
        }

        function rememberDisplayName(name) {
            if (name) localStorage.setItem('nasro:displayName', name);
        }

        function lastDisplayName() {
            return localStorage.getItem('nasro:displayName') || '';
        }

        function normalizeNameDraft(value) {
            return String(value || '').trim().replace(/\s+/g, ' ');
        }

        function formatMessageTime(ts) {
            if (!ts) return '';
            return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        function addRoomModeNotice() {
            if (!chatState.room) return;
            const list = contentList();
            const notice = document.createElement('div');
            notice.className = 'room-notice';
            if (isRoomHost()) {
                notice.textContent = 'Room host mode: selecting a match or channel changes playback for everyone in room ' + chatState.room.code + '.';
            } else if (!chatState.room.hostOnline) {
                notice.textContent = 'Room mode: the host is offline, so channel changes are paused until they return.';
            } else {
                notice.textContent = 'Room mode: only the host can change playback for room ' + chatState.room.code + '.';
            }
            list.insertBefore(notice, list.firstChild);
        }

        function setOverlay({ icon, title, detail, retry }) {
            let html = '';
            if (icon) html += icon;
            html += '<h3 style="margin:0; font-weight:600">' + (title || '') + '</h3>';
            if (detail) html += '<p style="color:#666; font-size:14px; margin-top:6px">' + detail + '</p>';
            if (retry) html += '<button onclick="retryLast()" style="margin-top:16px; padding:10px 16px; border-radius:10px; border:1px solid #222; background:#111; color:#fff; cursor:pointer;">Retry</button>';
            overlay.innerHTML = html;
            overlay.style.display = 'flex';
        }

        function retryLast() { if (lastPlay) play(lastPlay.type, lastPlay.id); }

        function closeMobileSidebar() {
            if (window.matchMedia('(max-width: 900px)').matches) sidebar.classList.remove('open');
        }

        function contentList() {
            return document.getElementById('content-list');
        }

        function setListLoading() {
            contentList().innerHTML = '<div style="padding:20px;text-align:center;opacity:0.5"><i class="fas fa-circle-notch fa-spin"></i></div>';
        }

        function setListMessage(message) {
            const list = contentList();
            list.innerHTML = '';
            const el = document.createElement('div');
            el.style.padding = '30px';
            el.style.textAlign = 'center';
            el.style.color = '#555';
            el.textContent = message;
            list.appendChild(el);
        }

        function text(value, fallback = '') {
            return value === null || value === undefined || value === '' ? fallback : String(value);
        }

        function logoUrl(value) {
            const raw = text(value).trim();
            if (!raw) return 'https://placehold.co/40';
            try {
                const parsed = new URL(raw, window.location.origin);
                return (parsed.protocol === 'http:' || parsed.protocol === 'https:') ? parsed.href : 'https://placehold.co/40';
            } catch (e) {
                return 'https://placehold.co/40';
            }
        }

        function addFade(el, index) {
            el.classList.add('fade-in');
            el.style.animationDelay = (index * 0.03) + 's';
            return el;
        }

        function createCard(index) {
            return addFade(document.createElement('div'), index);
        }

        function createLogo(src, className) {
            const img = document.createElement('img');
            img.src = logoUrl(src);
            if (className) img.className = className;
            img.onerror = () => {
                img.onerror = null;
                img.src = 'https://placehold.co/40';
            };
            return img;
        }

        function clearSearch() {
            document.getElementById('search').value = '';
        }

        function playVideo(videoEl) {
            const attempt = videoEl.play();
            if (attempt?.catch) {
                attempt.catch(() => showStatus('warn', 'Tap Play', 'Playback needs confirmation', 2500));
            }
        }

        async function switchTab(tab) {
            state.tab = tab;
            state.view = tab === 'matches' ? 'events' : 'categories';
            clearSearch();
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('btn-' + tab).classList.add('active');
            document.querySelector('.search-container').style.display = tab === 'rooms' ? 'none' : 'block';
            if (tab === 'rooms') {
                chatState.unread = 0;
                updateUnreadBadge();
            }
            if (tab === 'rooms') return chatState.room ? renderActiveRoom() : renderRoomsHome();
            setListLoading();

            const endpoint = tab === 'matches' ? '/api/events' : '/api/categories';
            try {
                const res = await fetch(endpoint);
                if (res.status === 401) return window.location.reload();
                if (!res.ok) throw new Error('load');
                state.data = await res.json();
                tab === 'matches' ? renderEvents(state.data) : renderCategories(state.data);
                addRoomModeNotice();
            } catch (e) {
                state.data = [];
                setListMessage('Unable to load content.');
            }
        }

        async function loadChannels(catId) {
            state.view = 'channels';
            clearSearch();
            setListLoading();
            try {
                const res = await fetch('/api/channels/' + encodeURIComponent(catId));
                if (res.status === 401) return window.location.reload();
                if (!res.ok) throw new Error('load');
                state.data = await res.json();
                renderChannels(state.data);
                addRoomModeNotice();
            } catch (e) {
                state.data = [];
                setListMessage('Unable to load channels.');
            }
        }

        function renderEvents(list) {
            const rows = [...list];
            if (!rows.length) return setListMessage('No matches.');
            rows.sort((a, b) => (a.is_live === b.is_live) ? a.start_ts - b.start_ts : (a.is_live ? -1 : 1));
            const listEl = contentList();
            listEl.innerHTML = '';
            rows.forEach((evt, i) => {
                const card = createCard(i);
                card.className += ' card event-card';
                if (evt.is_ended) card.classList.add('is-ended');
                card.onclick = () => selectMedia('event', evt.id);

                const meta = document.createElement('div');
                meta.className = 'event-meta';

                const league = document.createElement('span');
                league.className = 'event-league';
                league.textContent = text(evt.league, 'League');

                const badge = document.createElement('span');
                badge.className = 'status-pill ' + (evt.is_live ? 'status-live' : 'status-time');
                if (evt.is_live) {
                    badge.textContent = 'LIVE';
                } else if (evt.is_ended) {
                    badge.textContent = 'ENDED';
                } else {
                    badge.textContent = new Date((Number(evt.start_ts) || 0) * 1000).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
                }

                meta.appendChild(league);
                meta.appendChild(badge);

                const matchup = document.createElement('div');
                matchup.className = 'matchup';

                const left = document.createElement('div');
                left.className = 'team-block';
                left.appendChild(createLogo(evt.t1_logo, 'team-logo'));
                const leftName = document.createElement('span');
                leftName.className = 'team-name';
                leftName.textContent = text(evt.t1_name, 'Unknown');
                left.appendChild(leftName);

                const vs = document.createElement('span');
                vs.className = 'vs-tag';
                vs.textContent = 'VS';

                const right = document.createElement('div');
                right.className = 'team-block right';
                right.appendChild(createLogo(evt.t2_logo, 'team-logo'));
                const rightName = document.createElement('span');
                rightName.className = 'team-name';
                rightName.textContent = text(evt.t2_name, 'Unknown');
                right.appendChild(rightName);

                matchup.appendChild(left);
                matchup.appendChild(vs);
                matchup.appendChild(right);
                card.appendChild(meta);
                card.appendChild(matchup);
                listEl.appendChild(card);
            });
        }

        function renderCategories(list) {
            if (!list.length) return setListMessage('No categories.');
            const listEl = contentList();
            listEl.innerHTML = '';
            list.forEach((c, i) => {
                const card = createCard(i);
                card.className += ' card';
                card.style.justifyContent = 'space-between';
                card.style.padding = '18px';
                card.onclick = () => loadChannels(c.id);

                const name = document.createElement('span');
                name.style.fontWeight = '600';
                name.style.fontSize = '15px';
                name.textContent = text(c.name, 'Untitled');

                const icon = document.createElement('i');
                icon.className = 'fas fa-chevron-right';
                icon.style.color = '#444';
                icon.style.fontSize = '12px';

                card.appendChild(name);
                card.appendChild(icon);
                listEl.appendChild(card);
            });
        }

        function renderChannels(list) {
            const listEl = contentList();
            listEl.innerHTML = '';

            const back = createCard(0);
            back.className += ' card';
            back.style.justifyContent = 'center';
            back.style.color = 'var(--accent)';
            back.style.fontWeight = '700';
            back.style.fontSize = '13px';
            back.onclick = () => switchTab('channels');

            const backIcon = document.createElement('i');
            backIcon.className = 'fas fa-arrow-left';
            backIcon.style.marginRight = '8px';
            back.appendChild(backIcon);
            back.appendChild(document.createTextNode(' BACK'));
            listEl.appendChild(back);

            if (!list.length) {
                const empty = document.createElement('div');
                empty.style.padding = '30px';
                empty.style.textAlign = 'center';
                empty.style.color = '#555';
                empty.textContent = 'No channels.';
                listEl.appendChild(empty);
                return;
            }

            list.forEach((ch, i) => {
                const card = createCard(i + 1);
                card.className += ' card';
                card.style.padding = '12px';
                card.onclick = () => selectMedia('channel', ch.id);

                const logo = createLogo(ch.logo);
                logo.style.width = '32px';
                logo.style.height = '32px';
                logo.style.marginRight = '15px';
                logo.style.objectFit = 'contain';

                const name = document.createElement('span');
                name.style.fontWeight = '500';
                name.style.fontSize = '14px';
                name.style.minWidth = '0';
                name.style.overflow = 'hidden';
                name.style.textOverflow = 'ellipsis';
                name.textContent = text(ch.name, 'Untitled');

                card.appendChild(logo);
                card.appendChild(name);
                listEl.appendChild(card);
            });
        }

        function filter() {
            const q = document.getElementById('search').value.toLowerCase();
            const filtered = state.data.filter(i => JSON.stringify(i).toLowerCase().includes(q));
            if (state.view === 'events') return renderEvents(filtered);
            if (state.view === 'channels') return renderChannels(filtered);
            renderCategories(filtered);
        }

        function isRoomHost() {
            return Boolean(chatState.room && chatState.session && chatState.room.hostSessionId === chatState.session.sessionId);
        }

        function mediaToPlayerType(media) {
            return media.type === 'channel' ? 1 : 2;
        }

        function mediaLabel(media) {
            if (!media) return 'No channel selected.';
            return (media.type === 'channel' ? 'Channel' : 'Event') + ' #' + media.id;
        }

        function playMediaSelection(media) {
            if (!media) return;
            play(mediaToPlayerType(media), media.id);
        }

        function isPlayingMedia(media) {
            return Boolean(
                media
                && lastPlay
                && lastPlay.type === mediaToPlayerType(media)
                && String(lastPlay.id) === String(media.id)
            );
        }

        function receiveRoomSnapshot(room) {
            chatState.room = room;
            rememberRoom(room.code);
            updateRoomPlayerStatus();
            renderActiveRoom();

            if (!isRoomHost() && room.currentMedia) {
                if (!isPlayingMedia(room.currentMedia)) {
                    playMediaSelection(room.currentMedia);
                }
                if (room.playbackState) {
                    setTimeout(() => applyPlaybackState(room.playbackState, false), 900);
                }
            }
        }

        function readLocalPlaybackState() {
            const video = document.getElementById('player');
            if (!video || !Number.isFinite(video.currentTime)) return null;
            const live = getLiveMetrics(video);
            return {
                position: Math.max(0, video.currentTime || 0),
                paused: video.paused,
                liveEdge: live?.edge ?? null,
                liveLatency: live?.latency ?? null,
            };
        }

        function sendPlaybackSync(force = false, announce = false) {
            if (!chatState.room || !chatState.room.currentMedia || !isRoomHost()) return;
            if (!chatState.socket || !chatState.socket.connected) return;
            const now = Date.now();
            if (!force && now - lastPlaybackSyncSent < 4500) return;
            const state = readLocalPlaybackState();
            if (!state) return;
            lastPlaybackSyncSent = now;
            chatState.socket.emit('room:playback-sync', { state, announce });
        }

        function updatePlaybackSyncTimer() {
            const shouldRun = Boolean(chatState.room && chatState.room.currentMedia && isRoomHost() && chatState.socket?.connected);
            if (!shouldRun && playbackSyncTimer) {
                clearInterval(playbackSyncTimer);
                playbackSyncTimer = null;
                return;
            }
            if (shouldRun && !playbackSyncTimer) {
                playbackSyncTimer = setInterval(() => sendPlaybackSync(false), 5000);
            }
        }

        function seekTargetForVideo(video, target) {
            const window = getSeekableWindow(video);
            if (!window) return Math.max(0, target);
            return Math.min(
                Math.max(target, window.start),
                Math.max(window.start, window.end - LIVE_EDGE_MARGIN_SECONDS)
            );
        }

        function seekVideo(video, target, options = {}) {
            if (!video || !Number.isFinite(target)) return;
            if (options.remote) {
                applyingRemoteSync = true;
                setTimeout(() => { applyingRemoteSync = false; }, 350);
            }
            video.currentTime = target;
        }

        function applyPlaybackState(playbackState, manual = false, attempts = 0) {
            if (!playbackState || isRoomHost() || !chatState.room?.currentMedia) return;
            const video = document.getElementById('player');
            if (!video || video.readyState < 1) {
                if (manual) showStatus('warn', 'Sync Pending', 'Waiting for video metadata.', 1800);
                if (attempts < 10) {
                    setTimeout(() => applyPlaybackState(playbackState, manual, attempts + 1), 700);
                }
                return;
            }

            const elapsed = playbackState.paused ? 0 : Math.max(0, (Date.now() - playbackState.updatedAt) / 1000);
            const live = getLiveMetrics(video);
            const hostLatency = Number(playbackState.liveLatency);
            const hostIsNearLive = Number.isFinite(hostLatency) && hostLatency <= LIVE_EDGE_TOLERANCE_SECONDS;
            const hostPosition = playbackState.position + elapsed;
            const targetPosition = hostIsNearLive && live
                ? live.edge - Math.max(LIVE_EDGE_MARGIN_SECONDS, hostLatency)
                : hostPosition;
            const target = seekTargetForVideo(video, targetPosition);
            const drift = Math.abs(video.currentTime - target);

            if (manual || drift >= ROOM_SYNC_DRIFT_SECONDS) {
                seekVideo(video, target, { remote: true });
                if (manual || drift >= ROOM_SYNC_STRONG_DRIFT_SECONDS) {
                    showStatus('ok', 'Synced to Host', Math.round(drift) + 's drift corrected', 1800);
                } else {
                    showStatus('warn', 'Syncing', 'Matching host playback', 1200);
                }
            }

            if (playbackState.paused && !video.paused) {
                video.pause();
            } else if (!playbackState.paused && video.paused) {
                playVideo(video);
            }
        }

        function syncToHost() {
            const playbackState = chatState.room?.playbackState;
            if (!playbackState) {
                showStatus('warn', 'No Host Time', 'Wait for the host player to start.', 2200);
                return;
            }
            applyPlaybackState(playbackState, true);
        }

        function selectMedia(type, id) {
            if (chatState.room) {
                if (!isRoomHost()) {
                    showStatus('warn', 'Host Only', 'Only the room host can change the room channel.', 2500);
                    return;
                }
                ensureRoomSocket();
                chatState.socket.emit('room:set-media', { media: { type, id: String(id) } });
                return;
            }
            play(type === 'channel' ? 1 : 2, id);
        }

        async function chatFetch(path, options = {}) {
            const res = await fetch(path, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...(options.headers || {})
                }
            });
            const data = await res.json().catch(() => ({}));
            if (res.status === 401) window.location.reload();
            if (!res.ok) throw new Error(data.error || 'Request failed.');
            return data;
        }

        async function loadChatSession() {
            if (chatState.session) return chatState.session;
            chatState.session = await chatFetch('/chat/session');
            if (!chatState.session.displayName && lastDisplayName()) {
                try {
                    chatState.session = await persistChatName(lastDisplayName());
                } catch (e) {
                    localStorage.removeItem('nasro:displayName');
                }
            } else if (chatState.session.displayName) {
                rememberDisplayName(chatState.session.displayName);
            }
            return chatState.session;
        }

        function renderRoomsHome(message = '') {
            setListLoading();
            loadChatSession().then(session => {
                const list = contentList();
                list.innerHTML = '';
                const panel = document.createElement('div');
                panel.className = 'room-panel';

                const nameSection = document.createElement('div');
                nameSection.className = 'room-section';
                const nameLabel = document.createElement('div');
                nameLabel.className = 'room-label';
                nameLabel.textContent = 'Display name';
                const nameInput = document.createElement('input');
                nameInput.className = 'room-input';
                nameInput.id = 'room-display-name';
                nameInput.maxLength = 24;
                nameInput.value = session.displayName || '';
                nameInput.placeholder = 'Choose your name';
                const nameHint = document.createElement('div');
                nameHint.className = 'room-muted';
                nameHint.style.marginBottom = '8px';
                nameHint.textContent = session.displayName ? 'Saved for this browser.' : 'Type a safe display name. It saves automatically.';
                nameSection.appendChild(nameLabel);
                nameSection.appendChild(nameInput);
                nameSection.appendChild(nameHint);

                const roomSection = document.createElement('div');
                roomSection.className = 'room-section';
                const roomLabel = document.createElement('div');
                roomLabel.className = 'room-label';
                roomLabel.textContent = 'Room';
                const codeInput = document.createElement('input');
                codeInput.className = 'room-input';
                codeInput.placeholder = 'Room code';
                codeInput.autocapitalize = 'characters';
                const joinBtn = document.createElement('button');
                joinBtn.className = 'room-action room-secondary';
                joinBtn.textContent = 'Join Room';
                joinBtn.disabled = !session.displayName;
                joinBtn.onclick = () => joinRoom(codeInput.value);
                const createBtn = document.createElement('button');
                createBtn.className = 'room-action';
                createBtn.style.marginTop = '8px';
                createBtn.textContent = 'Create Room';
                createBtn.disabled = !session.displayName;
                createBtn.onclick = createRoom;
                let recoverBtn = null;
                const roomHint = document.createElement('div');
                roomHint.className = 'room-muted';
                roomHint.style.marginBottom = '8px';
                roomHint.textContent = session.displayName ? 'Create a room to get an invite code, or enter a code from a host.' : 'Room actions unlock when your name is saved.';
                roomSection.appendChild(roomLabel);
                roomSection.appendChild(codeInput);
                roomSection.appendChild(roomHint);
                roomSection.appendChild(joinBtn);
                roomSection.appendChild(createBtn);

                if (message) {
                    const msg = document.createElement('div');
                    msg.className = 'room-muted';
                    msg.textContent = message;
                    panel.appendChild(msg);
                }
                const rememberedCode = lastRoomCode();
                if (rememberedCode) {
                    const recoverSection = document.createElement('div');
                    recoverSection.className = 'room-section';
                    const recoverLabel = document.createElement('div');
                    recoverLabel.className = 'room-label';
                    recoverLabel.textContent = 'Last room';
                    const recoverText = document.createElement('div');
                    recoverText.className = 'room-current';
                    recoverText.textContent = rememberedCode;
                    const recoverHint = document.createElement('div');
                    recoverHint.className = 'room-muted';
                    recoverHint.style.margin = '8px 0';
                    recoverHint.textContent = 'You were in this room before reload.';
                    recoverBtn = document.createElement('button');
                    recoverBtn.className = 'room-action room-secondary';
                    recoverBtn.textContent = 'Rejoin Last Room';
                    recoverBtn.disabled = !session.displayName;
                    recoverBtn.onclick = () => joinRoom(rememberedCode);
                    const dismissBtn = document.createElement('button');
                    dismissBtn.className = 'room-action room-danger';
                    dismissBtn.style.marginTop = '8px';
                    dismissBtn.textContent = 'Forget Room';
                    dismissBtn.onclick = () => { forgetRoom(rememberedCode); renderRoomsHome(); };
                    recoverSection.appendChild(recoverLabel);
                    recoverSection.appendChild(recoverText);
                    recoverSection.appendChild(recoverHint);
                    recoverSection.appendChild(recoverBtn);
                    recoverSection.appendChild(dismissBtn);
                    panel.appendChild(recoverSection);
                }
                function syncNameControls(statusText) {
                    const hasSavedName = Boolean(chatState.session?.displayName);
                    joinBtn.disabled = !hasSavedName;
                    createBtn.disabled = !hasSavedName;
                    if (recoverBtn) recoverBtn.disabled = !hasSavedName;
                    roomHint.textContent = hasSavedName ? 'Create a room to get an invite code, or enter a code from a host.' : 'Room actions unlock when your name is saved.';
                    if (statusText) nameHint.textContent = statusText;
                }
                nameInput.oninput = () => queueChatNameSave(nameInput.value, {
                    onPending: text => syncNameControls(text),
                    onSaved: session => syncNameControls('Saved as ' + session.displayName + '.'),
                    onError: error => syncNameControls(error.message),
                });
                panel.appendChild(nameSection);
                panel.appendChild(roomSection);
                list.appendChild(panel);
            }).catch(e => setListMessage(e.message));
        }

        async function persistChatName(displayName) {
            const session = await chatFetch('/chat/name', {
                method: 'POST',
                body: JSON.stringify({ displayName })
            });
            rememberDisplayName(session.displayName);
            return session;
        }

        function queueChatNameSave(displayName, hooks = {}) {
            if (nameSaveTimer) clearTimeout(nameSaveTimer);
            const normalized = normalizeNameDraft(displayName);
            const currentName = chatState.session?.displayName || '';

            if (normalized === currentName) {
                hooks.onPending?.('Saved for this browser.');
                return;
            }
            if (normalized.length < 3) {
                hooks.onPending?.('Name must be at least 3 characters.');
                return;
            }

            hooks.onPending?.('Saving...');
            nameSaveTimer = setTimeout(async () => {
                try {
                    chatState.session = await persistChatName(normalized);
                    hooks.onSaved?.(chatState.session);
                } catch (e) {
                    hooks.onError?.(e);
                    showStatus('err', 'Name Rejected', e.message, 3000);
                }
            }, 550);
        }

        async function ensureNameReady(displayName) {
            const normalized = normalizeNameDraft(displayName);
            if (normalized && normalized !== chatState.session?.displayName) {
                if (nameSaveTimer) {
                    clearTimeout(nameSaveTimer);
                    nameSaveTimer = null;
                }
                chatState.session = await persistChatName(normalized);
            } else {
                await loadChatSession();
            }
            if (!chatState.session?.displayName) throw new Error('Type a display name first.');
            return chatState.session;
        }

        async function saveChatName(displayName) {
            try {
                chatState.session = await persistChatName(displayName);
                showStatus('ok', 'Name Saved', chatState.session.displayName, 1600);
                renderRoomsHome();
            } catch (e) {
                showStatus('err', 'Name Rejected', e.message, 3000);
            }
        }

        async function createRoom() {
            try {
                await ensureNameReady(document.getElementById('room-display-name')?.value || '');
                const data = await chatFetch('/chat/rooms', { method: 'POST', body: '{}' });
                connectRoom(data.code);
            } catch (e) {
                showStatus('err', 'Room Error', e.message, 3000);
            }
        }

        async function joinRoom(code) {
            try {
                await ensureNameReady(document.getElementById('room-display-name')?.value || '');
                const data = await chatFetch('/chat/rooms/join', {
                    method: 'POST',
                    body: JSON.stringify({ code })
                });
                connectRoom(data.code);
            } catch (e) {
                showStatus('err', 'Join Failed', e.message, 3000);
            }
        }

        function ensureRoomSocket() {
            if (chatState.socket) return chatState.socket;
            chatState.socket = io();
            chatState.socket.on('connect', () => {
                chatState.connection = 'connected';
                updateRoomPlayerStatus();
                if (chatState.room) chatState.socket.emit('room:join', { code: chatState.room.code });
            });
            chatState.socket.on('disconnect', () => {
                chatState.connection = 'disconnected';
                updateRoomPlayerStatus();
                showStatus('warn', 'Room Disconnected', 'Trying to reconnect chat.', 2500);
            });
            chatState.socket.io.on('reconnect_attempt', () => {
                chatState.connection = 'reconnecting';
                updateRoomPlayerStatus();
            });
            chatState.socket.on('connect_error', () => {
                chatState.connection = 'error';
                updateRoomPlayerStatus();
                showStatus('err', 'Room Offline', 'Unable to connect chat.', 3000);
            });
            chatState.socket.on('room:error', data => showStatus('err', 'Room Error', data.error || 'Action failed.', 3000));
            chatState.socket.on('room:snapshot', room => receiveRoomSnapshot(room));
            chatState.socket.on('room:member-joined', data => receiveRoomSnapshot(data.room));
            chatState.socket.on('room:member-left', data => receiveRoomSnapshot(data.room));
            chatState.socket.on('room:message', message => {
                if (!chatState.room) return;
                if (!chatState.room.messages.some(item => item.id === message.id)) {
                    chatState.room.messages.push(message);
                    noteRoomActivity();
                }
                renderActiveRoom();
            });
            chatState.socket.on('room:reaction', data => {
                if (!chatState.room) return;
                const message = chatState.room.messages.find(m => m.id === data.messageId);
                if (message) message.reactions = data.reactions;
                renderActiveRoom();
            });
            chatState.socket.on('room:media-changed', data => {
                chatState.room = data.room;
                rememberRoom(data.room.code);
                updateRoomPlayerStatus();
                renderActiveRoom();
                showStatus('ok', 'Room Synced', mediaLabel(data.media), 1800);
                playMediaSelection(data.media);
            });
            chatState.socket.on('room:playback-state', data => {
                chatState.room = data.room;
                rememberRoom(data.room.code);
                updateRoomPlayerStatus();
                renderActiveRoom();
                applyPlaybackState(data.playbackState, false);
            });
            chatState.socket.on('room:host-transferred', data => {
                chatState.room = data.room;
                rememberRoom(data.room.code);
                updateRoomPlayerStatus();
                renderActiveRoom();
                showStatus('ok', 'Controller Changed', isRoomHost() ? 'You are now host' : 'Room host changed', 2200);
            });
            chatState.socket.on('room:closed', data => {
                const code = chatState.room?.code || data.code;
                chatState.room = null;
                forgetRoom(code);
                noteRoomActivity();
                updateRoomPlayerStatus();
                renderRoomsHome('The host closed that room.');
                showStatus('warn', 'Room Closed', 'The host ended the room.', 3000);
            });
            chatState.socket.on('room:kicked', () => {
                const code = chatState.room?.code;
                chatState.room = null;
                forgetRoom(code);
                updateRoomPlayerStatus();
                renderRoomsHome('You were removed from that room.');
                setOverlay({ icon: '<i class="fas fa-user-slash" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'Removed From Room', detail: 'The host removed you from this room.' });
            });
            return chatState.socket;
        }

        function connectRoom(code) {
            const socket = ensureRoomSocket();
            if (socket.connected) socket.emit('room:join', { code });
            else {
                socket.once('connect', () => socket.emit('room:join', { code }));
                socket.connect();
            }
        }

        function renderActiveRoom() {
            updateRoomPlayerStatus();
            if (state.tab !== 'rooms') return;
            const room = chatState.room;
            if (!room) return renderRoomsHome();
            const list = contentList();
            list.innerHTML = '';
            const panel = document.createElement('div');
            panel.className = 'room-panel';

            const codeSection = document.createElement('div');
            codeSection.className = 'room-section';
            const codeLabel = document.createElement('div');
            codeLabel.className = 'room-label';
            codeLabel.textContent = isRoomHost() ? 'Invite code' : 'Joined room';
            const codeRow = document.createElement('div');
            codeRow.className = 'room-code';
            const codeText = document.createElement('span');
            codeText.textContent = room.code;
            const copyBtn = document.createElement('button');
            copyBtn.className = 'room-reaction';
            copyBtn.textContent = 'Copy Code';
            copyBtn.onclick = () => navigator.clipboard?.writeText(room.code).then(() => showStatus('ok', 'Copied', room.code, 1200));
            codeRow.appendChild(codeText);
            codeRow.appendChild(copyBtn);
            const current = document.createElement('div');
            current.className = 'room-current';
            current.style.marginTop = '10px';
            current.textContent = mediaLabel(room.currentMedia);
            const roleInfo = document.createElement('div');
            roleInfo.className = 'room-muted';
            roleInfo.style.marginTop = '8px';
            if (isRoomHost()) {
                roleInfo.textContent = 'You are host. Selecting a match or channel changes playback for everyone.';
            } else if (!room.hostOnline) {
                roleInfo.textContent = 'The host is offline. Channel changes resume when the host returns.';
            } else {
                roleInfo.textContent = 'Only the host can change the room channel.';
            }
            codeSection.appendChild(codeLabel);
            codeSection.appendChild(codeRow);
            codeSection.appendChild(current);
            codeSection.appendChild(roleInfo);
            if (room.currentMedia) {
                const syncBtn = document.createElement('button');
                syncBtn.className = 'room-action room-secondary';
                syncBtn.style.marginTop = '10px';
                syncBtn.textContent = isRoomHost() ? 'Send Sync Now' : 'Sync to Host';
                syncBtn.onclick = () => isRoomHost() ? sendPlaybackSync(true, true) : syncToHost();
                codeSection.appendChild(syncBtn);
            }

            const memberSection = document.createElement('div');
            memberSection.className = 'room-section';
            const memberLabel = document.createElement('div');
            memberLabel.className = 'room-label';
            memberLabel.textContent = 'Members (' + room.members.length + ')';
            memberSection.appendChild(memberLabel);
            room.members.forEach(member => {
                const row = document.createElement('div');
                row.className = 'room-member';
                const name = document.createElement('span');
                name.textContent = member.displayName;
                if (member.isHost) {
                    const pill = document.createElement('span');
                    pill.className = 'room-host-pill';
                    pill.textContent = 'HOST';
                    name.appendChild(pill);
                }
                row.appendChild(name);
                if (isRoomHost() && !member.isHost) {
                    const hand = document.createElement('button');
                    hand.className = 'room-reaction';
                    hand.textContent = 'Hand Control';
                    hand.onclick = () => {
                        if (confirm('Hand room control to ' + member.displayName + '?')) {
                            chatState.socket.emit('room:transfer-host', { sessionId: member.sessionId });
                        }
                    };
                    const kick = document.createElement('button');
                    kick.className = 'room-reaction room-danger';
                    kick.textContent = 'Kick';
                    kick.onclick = () => chatState.socket.emit('room:kick', { sessionId: member.sessionId });
                    row.appendChild(hand);
                    row.appendChild(kick);
                }
                memberSection.appendChild(row);
            });
            if (room.members.length <= 1) {
                const emptyMembers = document.createElement('div');
                emptyMembers.className = 'room-empty';
                emptyMembers.textContent = isRoomHost() ? 'Waiting for members to join with your code.' : 'No other members are online.';
                memberSection.appendChild(emptyMembers);
            }

            const chatSection = document.createElement('div');
            chatSection.className = 'room-section room-chat-section' + (chatState.chatOpen ? '' : ' collapsed');
            const chatLabel = document.createElement('div');
            chatLabel.className = 'room-label';
            chatLabel.textContent = 'Chat';
            const chatToggle = document.createElement('button');
            chatToggle.className = 'room-action room-secondary room-chat-toggle';
            chatToggle.textContent = chatState.chatOpen ? 'Hide Chat' : 'Show Chat';
            chatToggle.onclick = () => {
                chatState.chatOpen = !chatState.chatOpen;
                renderActiveRoom();
            };
            const chatBody = document.createElement('div');
            chatBody.className = 'room-chat-body';
            const feed = document.createElement('div');
            feed.className = 'room-chat';
            room.messages.forEach(message => feed.appendChild(renderRoomMessage(message)));
            if (!room.messages.length) {
                const emptyChat = document.createElement('div');
                emptyChat.className = 'room-empty';
                emptyChat.textContent = 'No messages yet.';
                feed.appendChild(emptyChat);
            }
            const input = document.createElement('input');
            input.className = 'room-input';
            input.maxLength = 300;
            input.placeholder = 'Message';
            input.onkeydown = e => { if (e.key === 'Enter') sendRoomMessage(input); };
            const send = document.createElement('button');
            send.className = 'room-action room-secondary';
            send.textContent = 'Send';
            send.onclick = () => sendRoomMessage(input);
            const composer = document.createElement('div');
            composer.className = 'room-composer';
            chatSection.appendChild(chatLabel);
            chatSection.appendChild(chatToggle);
            chatBody.appendChild(feed);
            composer.appendChild(input);
            composer.appendChild(send);
            chatBody.appendChild(composer);
            chatSection.appendChild(chatBody);

            const leave = document.createElement('button');
            leave.className = 'room-action room-danger';
            leave.textContent = 'Leave Room';
            leave.onclick = leaveRoom;
            const closeRoom = document.createElement('button');
            closeRoom.className = 'room-action room-danger';
            closeRoom.style.marginTop = '8px';
            closeRoom.textContent = 'Close Room';
            closeRoom.onclick = closeRoomAsHost;

            panel.appendChild(codeSection);
            panel.appendChild(memberSection);
            panel.appendChild(chatSection);
            panel.appendChild(leave);
            if (isRoomHost()) panel.appendChild(closeRoom);
            list.appendChild(panel);
            feed.scrollTop = feed.scrollHeight;
        }

        function renderRoomMessage(message) {
            const box = document.createElement('div');
            box.className = 'room-message' + (message.type === 'system' ? ' system' : '');
            const name = document.createElement('div');
            name.className = 'room-message-name';
            const nameText = document.createElement('span');
            nameText.textContent = message.displayName;
            const time = document.createElement('span');
            time.className = 'room-message-time';
            time.textContent = formatMessageTime(message.createdAt);
            name.appendChild(nameText);
            name.appendChild(time);
            const body = document.createElement('div');
            body.className = 'room-message-text';
            body.textContent = message.text;
            const reactions = document.createElement('div');
            reactions.className = 'room-reactions';
            const reactionIcons = {
                like: 'fa-thumbs-up',
                heart: 'fa-heart',
                laugh: 'fa-face-laugh',
                fire: 'fa-fire'
            };
            ['like', 'heart', 'laugh', 'fire'].forEach(reaction => {
                const btn = document.createElement('button');
                btn.className = 'room-reaction';
                const count = (message.reactions?.[reaction] || []).length;
                btn.title = reaction;
                btn.innerHTML = '<i class="fas ' + reactionIcons[reaction] + '"></i>' + (count ? ' ' + count : '');
                btn.onclick = () => chatState.socket.emit('room:reaction', { messageId: message.id, reaction });
                reactions.appendChild(btn);
            });
            box.appendChild(name);
            box.appendChild(body);
            if (message.type !== 'system') box.appendChild(reactions);
            return box;
        }

        function sendRoomMessage(input) {
            const text = input.value.trim();
            if (!text) return;
            chatState.socket.emit('room:message', { text });
            input.value = '';
        }

        function closeRoomAsHost() {
            if (!isRoomHost()) return;
            if (!confirm('Close this room for everyone?')) return;
            chatState.socket.emit('room:close');
        }

        function leaveRoom() {
            if (isRoomHost() && !confirm('Leave this room as host? Members can stay, but no one can change the channel until you return.')) {
                return;
            }
            const code = chatState.room?.code;
            if (chatState.socket) chatState.socket.emit('room:leave');
            chatState.room = null;
            forgetRoom(code);
            updateRoomPlayerStatus();
            renderRoomsHome('You left the room.');
        }

        // --- PLAYER ENGINE (FIXED) ---
        async function play(type, id) {
            const requestId = ++playRequestId;
            closeMobileSidebar();
            setOverlay({ icon: '<i class="fas fa-spinner fa-spin" style="font-size:30px; margin-bottom:15px; color:var(--accent)"></i>', title: 'Loading...', detail: 'Preparing stream' });
            if(player) { player.destroy(); player = null; }
            if(hls) { hls.destroy(); hls = null; }

            lastPlay = { type, id };
            const normalizedType = (type === 1 || type === 'channel') ? 'channel' : 'event';
            const url = '/proxy/' + normalizedType + '/' + id + '.m3u8';
            const videoEl = document.getElementById('player');
            videoEl.onloadedmetadata = null;

            // --- 1. PRE-FLIGHT CHECK (THE FIX) ---
            try {
                const check = await fetch(url, { method: 'HEAD' });
                if (requestId !== playRequestId) return;
                if (check.status !== 200) {
                    if (check.status === 404) throw new Error("offline");
                    if (check.status === 503) throw new Error("upstream");
                    throw new Error("error");
                }
            } catch (e) {
                if (requestId !== playRequestId) return;
                // Show Error Overlay Immediately
                if (!navigator.onLine) {
                    setOverlay({ icon: '<i class="fas fa-wifi" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'No Internet', detail: 'Check your connection', retry: true });
                } else if (e.message === 'offline') {
                    setOverlay({ icon: '<i class="fas fa-video-slash" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'Stream Offline', detail: 'This channel is currently down', retry: true });
                } else {
                    setOverlay({ icon: '<i class="fas fa-exclamation-triangle" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'Connection Error', detail: 'Unable to reach the stream source', retry: true });
                }
                return; // STOP EXECUTION
            }

            // --- 2. INITIALIZE IF CHECK PASSED ---
            const controls = ['play-large', 'play', 'volume', 'progress', 'rewind-btn', 'live-btn', 'quality-badge', 'pip', 'fullscreen'];

            try {
                if (Hls.isSupported()) {
                    hls = new Hls();
                    hls.loadSource(url);
                    hls.attachMedia(videoEl);
                    hls.on(Hls.Events.MANIFEST_PARSED, () => {
                        if (requestId !== playRequestId) return;
                        playVideo(videoEl);
                        initPlyr(controls);
                    });

                    // Handle Errors that happen MID-STREAM
                    hls.on(Hls.Events.ERROR, (event, data) => {
                        if (requestId !== playRequestId) return;
                        if (data.fatal) {
                            switch (data.type) {
                                case Hls.ErrorTypes.NETWORK_ERROR:
                                    console.log('fatal network error encountered, try to recover');
                                    hls.startLoad();
                                    break;
                                case Hls.ErrorTypes.MEDIA_ERROR:
                                    console.log('fatal media error encountered, try to recover');
                                    hls.recoverMediaError();
                                    break;
                                default:
                                    hls.destroy();
                                    setOverlay({ icon: '<i class="fas fa-video-slash" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'Stream Ended', detail: 'The broadcast has stopped', retry: true });
                                    break;
                            }
                        }
                    });

                } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
                    videoEl.src = url;
                    videoEl.onloadedmetadata = () => {
                        if (requestId !== playRequestId) return;
                        playVideo(videoEl);
                        initPlyr(controls);
                    };
                }
            } catch (e) {
                setOverlay({ icon: '<i class="fas fa-exclamation-circle" style="font-size:40px; color:#444; margin-bottom:15px;"></i>', title: 'Player Error', detail: 'Could not initialize video', retry: true });
            }
        }

        function getSeekableWindow(video) {
            if (!video?.seekable?.length) return null;
            let start = null;
            let end = null;
            for (let index = 0; index < video.seekable.length; index += 1) {
                const rangeStart = video.seekable.start(index);
                const rangeEnd = video.seekable.end(index);
                if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd)) continue;
                start = start === null ? rangeStart : Math.min(start, rangeStart);
                end = end === null ? rangeEnd : Math.max(end, rangeEnd);
            }
            if (start === null || end === null || end <= start) return null;
            return { start, end };
        }

        function getLiveMetrics(video) {
            const window = getSeekableWindow(video);
            if (!window || !Number.isFinite(video.currentTime)) return null;
            const latency = Math.max(0, window.end - video.currentTime);
            return {
                start: window.start,
                edge: window.end,
                latency,
                atLive: latency <= LIVE_EDGE_TOLERANCE_SECONDS,
            };
        }

        function jumpToLiveEdge() {
            const video = document.getElementById('player');
            const live = getLiveMetrics(video);
            if (!video || !live) {
                showStatus('warn', 'Live Edge Unavailable', 'Wait for the stream buffer.', 1800);
                return;
            }
            if (chatState.room && !isRoomHost()) {
                showStatus('warn', 'Room Sync', 'Members follow the host playback.', 2200);
                syncToHost();
                return;
            }

            const target = seekTargetForVideo(video, live.edge - LIVE_EDGE_MARGIN_SECONDS);
            seekVideo(video, target);
            playVideo(video);
            showStatus('ok', 'Live', 'Jumped to latest stream edge', 1400);
            setTimeout(() => sendPlaybackSync(true, true), 900);
        }

        function initPlyr(controls) {
            overlay.style.display = 'none';
            player = new Plyr('#player', {
                controls: ['play-large', 'play', 'volume', 'current-time', 'progress', 'duration', 'pip', 'fullscreen'],
                hideControls: true,
                resetOnEnd: true
            });

            // INJECT CUSTOM CONTROLS
            const container = document.querySelector('.plyr__controls');
            if(!container) return;

            const rwBtn = document.createElement('div');
            rwBtn.className = 'custom-control';
            rwBtn.innerHTML = '<i class="fas fa-rotate-left"></i><span style="margin-left:6px">-30s</span>';
            rwBtn.onclick = () => {
                const video = document.getElementById('player');
                seekVideo(video, seekTargetForVideo(video, (video.currentTime || 0) - 30));
                showStatus('warn', 'Rewind', '-30s', 1000);
            };

            const liveBtn = document.createElement('div');
            liveBtn.className = 'live-badge is-live';
            liveBtn.innerHTML = '<span class="live-dot"></span><span id="live-txt">LIVE</span>';
            liveBtn.onclick = jumpToLiveEdge;

            const qBadge = document.createElement('div');
            qBadge.className = 'quality-badge';
            qBadge.innerText = 'Auto';

            const pip = container.querySelector('[data-plyr="pip"]');
            if(pip) {
                container.insertBefore(rwBtn, pip);
                container.insertBefore(liveBtn, pip);
                container.insertBefore(qBadge, pip);
            } else {
                container.appendChild(rwBtn);
                container.appendChild(liveBtn);
                container.appendChild(qBadge);
            }

            function updateLiveBadge() {
                const video = document.querySelector('video');
                const live = getLiveMetrics(video);
                if(!live) return;
                const txt = document.getElementById('live-txt');

                if (!live.atLive) {
                    liveBtn.className = 'live-badge is-behind';
                    txt.innerText = 'GO LIVE (-' + Math.round(live.latency) + 's)';
                } else {
                    liveBtn.className = 'live-badge is-live';
                    txt.innerText = 'LIVE';
                }

                if(video.videoHeight) qBadge.innerText = video.videoHeight + 'p';
            }

            player.on('timeupdate', updateLiveBadge);
            player.on('progress', updateLiveBadge);
            player.on('seeked', updateLiveBadge);

            player.on('play', () => sendPlaybackSync(true));
            player.on('pause', () => sendPlaybackSync(true));
            player.on('seeking', () => {
                if (chatState.room && !isRoomHost() && !applyingRemoteSync) {
                    showStatus('warn', 'Room Sync', 'Members follow the host playback.', 1500);
                    setTimeout(syncToHost, 0);
                }
            });
            player.on('seeked', () => {
                if (!applyingRemoteSync) sendPlaybackSync(true);
            });
            setTimeout(() => {
                updateLiveBadge();
                sendPlaybackSync(true);
                if (!isRoomHost() && chatState.room?.playbackState) {
                    applyPlaybackState(chatState.room.playbackState, false);
                }
            }, 700);
        }
    </script>
</body>
</html>
`;

module.exports = {
    LOGIN_PAGE_HTML,
    MAIN_APP_HTML,
};
