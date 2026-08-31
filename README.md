# YacineTV Reverse-Engineered

I reverse-engineered the YacineTV app to understand its streaming protocol and rebuild key parts of the experience: a fast HLS proxy, playlist rewriting, and synchronized watch parties.

I started this project before **September 2025**.

I worked on this project in **January 2026**.

## What I built

- **Encrypted Protocol Client:** Reverse-engineered XOR timestamp-handshake decryption for upstream events, categories, and channels.
- **HLS Stream Proxy & Rewriter:** Dynamic playlist manifest rewriting that resolves relative segment paths and routes live streams through an authenticated proxy layer.
- **Real-Time Watch-Party State Engine:** Room-based synchronized playback with host-driven media changes, playback latency synchronization, and member moderation.
- **SSRF & Stream Safety Layer:** Strict URL normalization and subnet isolation blocking access to loopback, link-local, and private addresses.
- **Security & Rate Controls:** Signed HMAC-SHA256 session cookies, multi-tiered sliding-window rate limiters, and role-based room access control.

## Application interface

![YacineTV web application interface](assets/app-screenshot.png)

*Note: Stream canvas is blacked out in documentation screenshots for copyright compliance.*

## System design

I designed the architecture around decoupled, deterministic modules separating protocol decryption, stream proxying, and real-time state synchronization.

![YacineTV reverse-engineered architecture](assets/system-architecture.svg)

### Protocol decryption route

1. Fetch encrypted payloads from the upstream API with configured mobile client headers.
2. Extract the ephemeral timestamp header (`t`).
3. Construct the dynamic XOR key by concatenating the static protocol secret with the timestamp.
4. Perform byte-level XOR decryption on the base64-decoded payload to deserialize the JSON catalog.

### HLS proxy & manifest rewriter route

1. Authenticate incoming media requests through signed passkey verification.
2. Validate upstream playlist URLs against the SSRF safety filter (blocking private ranges: `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).
3. Fetch the master `.m3u8` manifest using upstream-compatible headers (`User-Agent`, `Referer`).
4. Rewrite `#EXTINF` segment paths and `#EXT-X-KEY:URI` attributes to point to the secure local proxy endpoint with bound session identifiers (`sid`).
5. Cache active stream sessions and stream media chunks with correct MIME headers (`application/vnd.apple.mpegurl` and `video/MP2T`).

### Watch-party synchronization route

1. Issue cryptographically signed session cookies using HMAC-SHA256.
2. Enforce room creation and join rules with collision-resistant room codes (`XXXX-0000`).
3. Manage host privileges: only room creators can switch active channels, seek, pause, or transfer host ownership.
4. Broadcast live playback timestamps (`position`, `liveEdge`, `liveLatency`) across connected sockets with sliding-window flood protection.
5. Provide host moderation capabilities including member eviction and instant room teardown.

## Security controls

- **SSRF Defense:** Every upstream URL is inspected; localhost, IPv4 private blocks, IPv6 loopback, and non-HTTP protocols are rejected.
- **Signed Session Tokens:** Chat session cookies are signed with HMAC-SHA256 and validated using timing-safe comparisons (`crypto.timingSafeEqual`).
- **Role-Based Access Control:** Host-only actions (channel selection, sync, kick, room close) are enforced at both store and socket boundaries.
- **Multi-Tiered Rate Limiting:** Dedicated rate gates for HTTP endpoints (login, room creation, joining) and WebSocket events (messages, reactions, playback sync).
- **Input Sanitization:** Display names, chat messages, and reaction types are filtered against length constraints, character allow-lists, and profanity blocklists.
- **Header Masking:** Stream proxying preserves required upstream headers while stripping internal infrastructure metadata.

## Engineering decisions

- I separated the stream proxy from the room state machine so streaming performance is completely independent of chat volume.
- I implemented dynamic HLS manifest rewriting to ensure player clients can seamlessly stream cross-origin content without CORS failures or exposed upstream tokens.
- I used an in-memory deterministic room state store with strict lifecycle cleanup when rooms become empty.
- I isolated rate-limiting logic into reusable sliding-window gates to protect socket event handlers against flood attacks.
- I wrote comprehensive automated tests covering XOR decryption, URL safety checks, HLS manifest rewriting, and multi-client socket synchronization.

## Technology stack

| Component | Role |
| --- | --- |
| Node.js & Express 5 | Core HTTP server, routing, and middleware pipeline |
| Socket.IO | Real-time bi-directional room state synchronization |
| Axios | Upstream encrypted API communication and stream fetching |
| Helmet & Express Rate Limit | HTTP security headers and IP-based rate protection |
| Node.js Crypto | HMAC-SHA256 cookie signing and XOR stream decryption |
| Node.js Test Runner | Built-in deterministic unit and integration test suite |

## Verification

To verify the test suite and validate all source files:

```bash
# Verify syntax across all modules
npm run check

# Run the complete test suite
npm test

# Run full verification pipeline
npm run verify
```
