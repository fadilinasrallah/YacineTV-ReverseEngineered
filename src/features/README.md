# Feature Modules

Mount optional app features from `src/features/index.js`.

A future feature should live in its own folder and expose a small registration function or router. For example, a chat room could be added as `src/features/chat/`, then mounted from `registerFeatureModules(app, context)` without changing `index.js`, the stream proxy, or the API routes.

Use the shared `context` object for common dependencies:

- `config`
- `requireAuth`
- `apiClient`
- `streamService`
