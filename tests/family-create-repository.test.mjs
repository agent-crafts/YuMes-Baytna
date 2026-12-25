import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: "export { createFamily } from './src/server/modules/families/infrastructure/d1-family-management.repository.ts';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
});
const { createFamily } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")
);

function envWithChanges(familyChanges, membershipChanges) {
  return {
    DB: {
      prepare: (sql) => ({ bind: (...args) => ({ sql, args }) }),
      batch: async (statements) => {
        assert.equal(statements.length, 2);
        assert.equal(statements[0].args[0], statements[1].args[2]);
        return [
          { meta: { changes: familyChanges } },
          { meta: { changes: membershipChanges } },
        ];
      },
    },
  };
}

test("creation succeeds when default category trigger contributes to D1 changes", async () => {
  const family = await createFamily(envWithChanges(11, 1), "alice", "Home");
  assert.ok(family.id);
  assert.equal(family.name, "Home");
  assert.equal(family.role, "responsible");
});

test("creation still rejects inactive users and missing creator membership", async () => {
  assert.equal(await createFamily(envWithChanges(0, 0), "alice", "Home"), null);
  assert.equal(await createFamily(envWithChanges(11, 0), "alice", "Home"), null);
});
