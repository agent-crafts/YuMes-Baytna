# Engineering instructions

- Keep one Cloudflare Worker deployment with React static assets and Hono API.
- Keep client, server and shared contracts separate. Never import server code into client.
- Use semantic CSS tokens from src/theme/tokens.css; no raw theme colors in components.
- All user-facing copy must have Arabic and English translations; use logical CSS properties for RTL.
- Do not add business features or cloud bindings without explicit scope.
- Never commit credentials or household data. Future API access must enforce household isolation.
- Run npm run typecheck and npm run build before merging. Verify /api/health and direct navigation to client routes.
- Work on feature branches and open PRs; do not push directly to main.
