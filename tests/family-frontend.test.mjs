import test from "node:test";
import assert from "node:assert/strict";
import {
  familySelectionKey,
  resolveFamilySelection,
} from "../src/client/families/family-selection.ts";
import {
  familyApi,
  FamilyApiError,
} from "../src/client/families/family-api.ts";

test("family selection is user-specific and rejects stale memberships", () => {
  const families = [{ id: "family-a" }, { id: "family-b" }];
  assert.notEqual(familySelectionKey("alice"), familySelectionKey("bob"));
  assert.notEqual(
    familySelectionKey("alice/bob"),
    familySelectionKey("alice%2Fbob"),
  );
  assert.equal(resolveFamilySelection(families, "family-b"), "family-b");
  assert.equal(resolveFamilySelection(families, "removed"), "family-a");
  assert.equal(resolveFamilySelection(families, null), "family-a");
  assert.equal(resolveFamilySelection([], "family-b"), null);
});

test("family client uses scoped routes, same-origin credentials and JSON mutations", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, ...options });
    return Response.json({
      family: { id: "new", name: "Home", role: "responsible" },
      members: [],
      families: [],
    });
  });

  await familyApi.list();
  await familyApi.members("family/a");
  await familyApi.create("Home");
  await familyApi.rename("family/a", "New name");
  await familyApi.addMember("family/a", "member@example.com", "member");
  await familyApi.changeRole("family/a", "user/b", "responsible");
  await familyApi.removeMember("family/a", "user/b");
  await familyApi.delete("family/a");

  assert.deepEqual(
    calls.map(({ url, method }) => [url, method ?? "GET"]),
    [
      ["/api/families", "GET"],
      ["/api/families/family%2Fa/members", "GET"],
      ["/api/families", "POST"],
      ["/api/families/family%2Fa", "PATCH"],
      ["/api/families/family%2Fa/members", "POST"],
      ["/api/families/family%2Fa/members/user%2Fb", "PATCH"],
      ["/api/families/family%2Fa/members/user%2Fb", "DELETE"],
      ["/api/families/family%2Fa", "DELETE"],
    ],
  );
  assert.ok(
    calls.every(
      (call) => call.credentials === "same-origin" && call.cache === "no-store",
    ),
  );
  assert.ok(
    calls
      .filter((call) => call.body)
      .every((call) => call.headers["Content-Type"] === "application/json"),
  );
  assert.deepEqual(JSON.parse(calls[4].body), {
    email: "member@example.com",
    role: "member",
  });
  assert.deepEqual(JSON.parse(calls[5].body), { role: "responsible" });
});

test("family client preserves authorization and conflict errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "forbidden" }, { status: 403 }),
  );
  await assert.rejects(
    familyApi.members("other"),
    (error) =>
      error instanceof FamilyApiError &&
      error.status === 403 &&
      error.code === "forbidden",
  );
  t.mock.restoreAll();
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "member_remove_conflict" }, { status: 409 }),
  );
  await assert.rejects(
    familyApi.removeMember("family-a", "user-a"),
    (error) => error instanceof FamilyApiError && error.status === 409,
  );
});
