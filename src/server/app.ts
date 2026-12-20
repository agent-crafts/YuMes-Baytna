import { Hono } from 'hono';

import { VERSION } from '../shared/version';

export const app = new Hono();

app.get('/api/health', (c) => c.json({ status: 'ok', version: VERSION }));

app.notFound((c) => c.json({ error: 'not_found' }, 404));

app.onError((error, c) => {
  console.error('API error', error);
  return c.json({ error: 'internal_error' }, 500);
});
