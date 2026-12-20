# Application foundation

React SPA and Hono API share one Cloudflare Worker deployment and origin. Static assets serve client routes with SPA fallback; /api/* runs the Worker first, including unknown API routes. Client routes and translations are centralized. Locale preference is stored locally; no personal data is collected.

Future server modules belong under src/server/modules, shared contracts under src/shared. D1, authentication, PWA offline support, and financial features are deferred. No fake financial metrics are shown.

Validation: npm install; npm run typecheck; npm run build; npm run dev. Verify /api/health returns version 0.2.0, /api/unknown returns JSON 404, direct /requests navigation loads the shell, and language switching persists and changes direction. Check mobile menu and keyboard navigation.
