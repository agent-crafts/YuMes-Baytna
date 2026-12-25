# Engineering instructions

- Keep one Cloudflare Worker deployment with React static assets and Hono API.
- Keep client, server and shared contracts separate. Never import server code into client.
- Use semantic CSS tokens from src/theme/tokens.css; no raw theme colors in components.
- All user-facing copy must have Arabic and English translations; use logical CSS properties for RTL.
- Do not add business features or cloud bindings without explicit scope.
- Never commit credentials or household data. Future API access must enforce household isolation.
- Run npm run typecheck and npm run build before merging. Verify /api/health and direct navigation to client routes.
- Work on feature branches and open PRs; do not push directly to main.

## Readability and formatting
- Use two-space indentation, one statement or CSS declaration per line, and blank lines between logical blocks.
- Keep JSX multiline when it has multiple props or nested children. Group imports, state, effects, handlers and rendering logically.
- Prefer descriptive names and small cohesive components. Avoid compressed code and accumulating CSS overrides; edit the owning rule where practical.
- Use centralized design tokens. Run `npm run format` and `npm run format:check` before opening or updating a PR, followed by typecheck and build.
- Keep formatting-only changes separate from behavior changes.

## Feature architecture
Use Users as the reference for incremental modular-monolith refactoring. Keep existing modules compatible until migrated.
- Server domain: pure policies and types, no HTTP or persistence imports.
- Application: use cases and repository contracts, no Hono, D1 or infrastructure dependencies.
- Infrastructure: database adapters, SQL and composition factories; preserve transactional authorization checks.
- Presentation: HTTP validation, status mapping and service invocation; no SQL or direct persistence calls. Composition factories are allowed.
- Client features: API transport, hooks, components and page composition. Only API modules perform network requests.
- Shared contracts: transport DTOs, request and response types; never import client or server implementation.
- Expose feature entry points through index.ts. Avoid cross-feature deep imports.
- Run npm test and npm run build; architecture tests enforce the Users reference boundaries.
