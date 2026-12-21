# YuMes-Baytna | بيتنا

Cloudflare-native household management application. v0.3.0 introduces Google
authentication and D1 identity storage. Business modules remain placeholders.

Node.js 22+ recommended.

```sh
npm install
npm run db:migrate:local
npm run dev
npm run build
```

Production deployment is managed by Cloudflare Workers Builds on main.
See [deployment](docs/deployment.md) and [authentication](docs/authentication.md)
for configuration and migration instructions.

For local test accounts, see [test data](docs/test-data.md).

See [architecture](docs/architecture.md), [design system](docs/design-system.md)
and [engineering instructions](AGENTS.md). Health endpoint: /api/health.
