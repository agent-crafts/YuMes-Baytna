import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("family page renders in both languages and restricts management to parents", async () => {
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  try {
    const { FamilyPage } = await server.ssrLoadModule(
      "/src/client/pages/family/FamilyPage.tsx",
    );
    for (const locale of ["en", "ar"]) {
      for (const role of ["parent", "member"]) {
        const selected = { id: "family-a", name: "Home", memberCount: 3, role };
        const workspace = {
          selected,
          families: [selected],
          loading: false,
          failed: false,
          select() {},
          refresh() {},
        };
        const markup = renderToStaticMarkup(
          createElement(FamilyPage, {
            locale,
            workspace,
            currentUserId: "user-a",
          }),
        );
        assert.ok(markup.includes(locale === "ar" ? "عائلاتي" : "My families"));
        assert.ok(
          markup.includes(locale === "ar" ? "إنشاء عائلة" : "Create family"),
        );
        assert.equal(
          markup.includes(locale === "ar" ? "إضافة عضو" : "Add member"),
          role === "parent",
        );
        assert.equal(
          markup.includes(locale === "ar" ? "تعديل الاسم" : "Edit name"),
          role === "parent",
        );
        assert.equal(
          markup.includes(locale === "ar" ? "حذف العائلة" : "Delete family"),
          role === "parent",
        );
        assert.ok(markup.includes('aria-pressed="true"'));
      }
    }
  } finally {
    await server.close();
  }
});
