import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [filename, ...extra] = process.argv.slice(2);
const seedFile =
  filename && /^[a-z0-9][a-z0-9-]*\.sql$/i.test(filename)
    ? fileURLToPath(new URL(`./seeding/${filename}`, import.meta.url))
    : null;

if (!seedFile || extra.length || !existsSync(seedFile)) {
  console.error('Provide one existing SQL filename from scripts/seeding, e.g. npm run db:seed -- categories.sql');
  process.exit(1);
}

const result = spawnSync(
  `wrangler d1 execute DB --local --file scripts/seeding/${filename}`,
  { cwd: fileURLToPath(new URL('../', import.meta.url)), shell: true, stdio: 'inherit' },
);

if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
