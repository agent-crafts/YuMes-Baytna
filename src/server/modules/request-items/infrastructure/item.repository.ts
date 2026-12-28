import type { Env } from "../../../env";
import type {
  RequestItem,
  RequestItemCatalogEntry,
  RequestItemOverrideInput,
  RequestItemPageResponse,
} from "../../../../shared/contracts/request-items";
import {
  resolvePagination,
  type Pagination,
} from "../../../../shared/pagination.ts";

const member = `EXISTS (SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
 WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1)`;
const manager = member.replace("AND u.is_active", "AND m.role = 'responsible' AND u.is_active");
const selectedCategory = `EXISTS (
  SELECT 1 FROM family_request_category AS selection
  JOIN request_category_catalog AS category ON category.id = selection.category_id
  WHERE selection.family_id = family_item.family_id
    AND selection.category_id = catalog.category_id
    AND selection.is_selected = 1 AND category.is_active = 1
)`;

export function itemRepository(env: Env) {
  return {
    async list(family: string, actor: string, categoryId: string) {
      return (
        await env.DB.prepare(
          `SELECT family_item.id, family_item.family_id AS familyId,
            catalog.category_id AS categoryId,
            coalesce(family_item.title_override, catalog.title) AS title,
            catalog.default_unit AS defaultUnit
          FROM family_request_item AS family_item
          JOIN request_item_catalog AS catalog ON catalog.id = family_item.item_id
          WHERE family_item.family_id = ? AND catalog.category_id = ?
            AND family_item.is_selected = 1 AND catalog.is_active = 1
            AND ${member} AND ${selectedCategory}
          ORDER BY title COLLATE NOCASE, family_item.id`,
        )
          .bind(family, categoryId, family, actor)
          .all<RequestItem>()
      ).results;
    },
    async listPage(
      family: string,
      actor: string,
      categoryId: string,
      request: Pagination,
      search: string,
    ): Promise<RequestItemPageResponse> {
      const searchClause = search
        ? "AND instr(lower(coalesce(family_item.title_override, catalog.title)), lower(?)) > 0"
        : "";
      const filter = `family_item.family_id = ? AND catalog.category_id = ?
        AND ${member} AND ${selectedCategory}
        AND family_item.is_selected = 1 AND catalog.is_active = 1 ${searchClause}`;
      const bindings = [
        family,
        categoryId,
        family,
        actor,
        ...(search ? [search] : []),
      ];
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total
        FROM family_request_item AS family_item
        JOIN request_item_catalog AS catalog ON catalog.id = family_item.item_id
        WHERE ${filter}`,
      )
        .bind(...bindings)
        .first<{ total: number }>();
      if (!countRow) throw new Error("Unable to count request items");

      const { offset, ...pagination } = resolvePagination(
        request,
        countRow.total,
      );
      const items = (
        await env.DB.prepare(
          `SELECT family_item.id, family_item.family_id AS familyId,
            catalog.category_id AS categoryId,
            coalesce(family_item.title_override, catalog.title) AS title,
            catalog.default_unit AS defaultUnit
          FROM family_request_item AS family_item
          JOIN request_item_catalog AS catalog ON catalog.id = family_item.item_id
          WHERE ${filter}
          ORDER BY title COLLATE NOCASE, family_item.id LIMIT ? OFFSET ?`,
        )
          .bind(...bindings, pagination.pageSize, offset)
          .all<RequestItem>()
      ).results;
      return { items, pagination };
    },
    async selectionCatalog(
      family: string,
      actor: string,
      categoryId: string,
    ): Promise<RequestItemCatalogEntry[]> {
      const rows = (
        await env.DB.prepare(
          `SELECT catalog.id, catalog.category_id AS categoryId, catalog.title,
            catalog.default_unit AS defaultUnit,
            coalesce(family_item.is_selected, 0) AS selected,
            catalog.is_active AS isActive
          FROM request_item_catalog AS catalog
          LEFT JOIN family_request_item AS family_item
            ON family_item.family_id = ? AND family_item.item_id = catalog.id
          WHERE catalog.category_id = ?
            AND (catalog.is_active = 1 OR family_item.is_selected = 1)
            AND ${member}
            AND EXISTS (
              SELECT 1 FROM family_request_category AS selection
              JOIN request_category_catalog AS category
                ON category.id = selection.category_id
              WHERE selection.family_id = ? AND selection.category_id = catalog.category_id
                AND selection.is_selected = 1 AND category.is_active = 1
            )
          ORDER BY catalog.title COLLATE NOCASE, catalog.id`,
        )
          .bind(family, categoryId, family, actor, family)
          .all<
            Omit<RequestItemCatalogEntry, "selected" | "isActive"> & {
              selected: number;
              isActive: number;
            }
          >()
      ).results;
      return rows.map(({ selected, isActive, ...item }) => ({
        ...item,
        selected: selected === 1,
        isActive: isActive === 1,
      }));
    },
    async saveSelection(
      family: string,
      actor: string,
      categoryId: string,
      itemIds: string[],
    ) {
      if (new Set(itemIds).size !== itemIds.length) return false;
      const authorized = await env.DB.prepare(
        `SELECT 1
        WHERE ${manager}
          AND EXISTS (
            SELECT 1 FROM family_request_category AS selection
            JOIN request_category_catalog AS category
              ON category.id = selection.category_id
            WHERE selection.family_id = ? AND selection.category_id = ?
              AND selection.is_selected = 1 AND category.is_active = 1
          )`,
      )
        .bind(family, actor, family, categoryId)
        .first();
      if (!authorized) return false;

      if (itemIds.length > 0) {
        const placeholders = itemIds.map(() => "?").join(", ");
        const available = await env.DB.prepare(
          `SELECT catalog.id
          FROM request_item_catalog AS catalog
          WHERE catalog.category_id = ? AND catalog.is_active = 1
            AND catalog.id IN (${placeholders})
            AND ${manager}
            AND EXISTS (
              SELECT 1 FROM family_request_category AS selection
              JOIN request_category_catalog AS category
                ON category.id = selection.category_id
              WHERE selection.family_id = ? AND selection.category_id = catalog.category_id
                AND selection.is_selected = 1 AND category.is_active = 1
            )`,
        )
          .bind(categoryId, ...itemIds, family, actor, family)
          .all<{ id: string }>();
        if (available.results.length !== itemIds.length) return false;
      }

      const statements = [
        env.DB.prepare(
          `UPDATE family_request_item AS family_item
          SET is_selected = 0
          WHERE family_item.family_id = ? AND family_item.is_selected = 1
            AND EXISTS (
              SELECT 1 FROM request_item_catalog AS catalog
              WHERE catalog.id = family_item.item_id AND catalog.category_id = ?
            )
            AND ${manager}
            AND EXISTS (
              SELECT 1 FROM family_request_category AS selection
              JOIN request_category_catalog AS category
                ON category.id = selection.category_id
              WHERE selection.family_id = ? AND selection.category_id = ?
                AND selection.is_selected = 1 AND category.is_active = 1
            )`,
        ).bind(family, categoryId, family, actor, family, categoryId),
      ];
      const existingIds =
        itemIds.length > 0
          ? new Set(
              (
                await env.DB.prepare(
                  `SELECT item_id AS itemId
                  FROM family_request_item
                  WHERE family_id = ? AND item_id IN (${itemIds.map(() => "?").join(", ")})`,
                )
                  .bind(family, ...itemIds)
                  .all<{ itemId: string }>()
              ).results.map((row) => row.itemId),
            )
          : new Set<string>();

      for (const itemId of itemIds) {
        statements.push(
          existingIds.has(itemId)
            ? env.DB.prepare(
                `UPDATE family_request_item
                SET is_selected = 1
                WHERE family_id = ? AND item_id = ?
                  AND ${manager}
                  AND EXISTS (
                    SELECT 1 FROM request_item_catalog AS catalog
                    WHERE catalog.id = ? AND catalog.category_id = ? AND catalog.is_active = 1
                  )
                  AND EXISTS (
                    SELECT 1 FROM family_request_category AS selection
                    JOIN request_category_catalog AS category
                      ON category.id = selection.category_id
                    WHERE selection.family_id = ? AND selection.category_id = ?
                      AND selection.is_selected = 1 AND category.is_active = 1
                  )`,
              ).bind(
                family,
                itemId,
                family,
                actor,
                itemId,
                categoryId,
                family,
                categoryId,
              )
            : env.DB.prepare(
                `INSERT INTO family_request_item
                  (id, family_id, item_id, is_selected)
                SELECT ?, ?, catalog.id, 1
                FROM request_item_catalog AS catalog
                WHERE catalog.id = ? AND catalog.category_id = ? AND catalog.is_active = 1
                  AND ${manager}
                  AND EXISTS (
                    SELECT 1 FROM family_request_category AS selection
                    JOIN request_category_catalog AS category
                      ON category.id = selection.category_id
                    WHERE selection.family_id = ? AND selection.category_id = ?
                      AND selection.is_selected = 1 AND category.is_active = 1
                  )
                  AND NOT EXISTS (
                    SELECT 1 FROM family_request_item AS existing
                    WHERE existing.family_id = ? AND existing.item_id = catalog.id
                  )`,
              ).bind(
                crypto.randomUUID(),
                family,
                itemId,
                categoryId,
                family,
                actor,
                family,
                categoryId,
                family,
              ),
        );
      }

      const results = await env.DB.batch(statements);
      return results.slice(1).every((result) => result.meta.changes === 1);
    },
    async update(
      family: string,
      actor: string,
      id: string,
      input: RequestItemOverrideInput,
    ) {
      return (
        await env.DB.prepare(
          `UPDATE OR IGNORE family_request_item AS family_item
          SET title_override = NULLIF(
                ? COLLATE BINARY,
                (SELECT catalog.title COLLATE BINARY FROM request_item_catalog AS catalog
                 WHERE catalog.id = family_item.item_id)
              )
          WHERE family_item.family_id = ? AND family_item.id = ?
            AND family_item.is_selected = 1 AND ${manager}
            AND EXISTS (
              SELECT 1 FROM request_item_catalog AS catalog
              WHERE catalog.id = family_item.item_id
                AND catalog.is_active = 1
            )
            AND NOT EXISTS (
              SELECT 1
              FROM family_request_item AS sibling
              JOIN request_item_catalog AS sibling_catalog
                ON sibling_catalog.id = sibling.item_id
              WHERE sibling.family_id = family_item.family_id
                AND sibling_catalog.category_id = (
                  SELECT catalog.category_id
                  FROM request_item_catalog AS catalog
                  WHERE catalog.id = family_item.item_id
                )
                AND sibling.id <> family_item.id
                AND sibling.is_selected = 1 AND sibling_catalog.is_active = 1
                AND coalesce(sibling.title_override, sibling_catalog.title) = ? COLLATE NOCASE
            )`,
        )
          .bind(input.title, family, id, family, actor, input.title)
          .run()
      ).meta.changes === 1;
    },
    async remove(family: string, actor: string, id: string) {
      return (
        await env.DB.prepare(
          `UPDATE family_request_item
          SET is_selected = 0
          WHERE family_id = ? AND id = ? AND is_selected = 1 AND ${manager}`,
        )
          .bind(family, id, family, actor)
          .run()
      ).meta.changes === 1;
    },
  };
}
