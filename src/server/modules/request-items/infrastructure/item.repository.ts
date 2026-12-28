import type { Env } from "../../../env";
import type {
  RequestItem,
  RequestItemInput,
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
  JOIN request_category_catalog AS catalog ON catalog.id = selection.category_id
  WHERE selection.family_id = request_item.family_id
    AND selection.category_id = request_item.category_id
    AND selection.is_selected = 1 AND catalog.is_active = 1
)`;

export function itemRepository(env: Env) {
  return {
    async list(family: string, actor: string, categoryId: string) {
      return (await env.DB.prepare(`SELECT id, family_id AS familyId, category_id AS categoryId, title, default_unit AS defaultUnit
        FROM request_item WHERE family_id = ? AND category_id = ? AND ${member}
          AND ${selectedCategory} ORDER BY title`)
        .bind(family, categoryId, family, actor).all<RequestItem>()).results;
    },
    async listPage(
      family: string,
      actor: string,
      categoryId: string,
      request: Pagination,
      search: string,
    ): Promise<RequestItemPageResponse> {
      const searchClause = search
        ? "AND instr(lower(title), lower(?)) > 0"
        : "";
      const filter = `family_id = ? AND category_id = ? AND ${member} AND ${selectedCategory} ${searchClause}`;
      const bindings = [
        family,
        categoryId,
        family,
        actor,
        ...(search ? [search] : []),
      ];
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM request_item WHERE ${filter}`,
      )
        .bind(...bindings)
        .first<{ total: number }>();
      if (!countRow) throw new Error("Unable to count request items");

      const { offset, ...pagination } = resolvePagination(
        request,
        countRow.total,
      );
      const items = (
        await env.DB.prepare(`SELECT id, family_id AS familyId, category_id AS categoryId, title, default_unit AS defaultUnit
          FROM request_item WHERE ${filter} ORDER BY title, id LIMIT ? OFFSET ?`)
          .bind(...bindings, pagination.pageSize, offset)
          .all<RequestItem>()
      ).results;
      return { items, pagination };
    },
    async create(family: string, actor: string, input: RequestItemInput, fromRequest = false) {
      const id = crypto.randomUUID();
      const result = await env.DB.prepare(`INSERT OR IGNORE INTO request_item (id, family_id, category_id, title, default_unit)
        SELECT ?, ?, ?, ?, ? WHERE ${fromRequest ? member : manager}
          AND EXISTS (
            SELECT 1 FROM family_request_category AS selection
            JOIN request_category_catalog AS catalog ON catalog.id = selection.category_id
            WHERE selection.family_id = ? AND selection.category_id = ?
              AND selection.is_selected = 1 AND catalog.is_active = 1
          )`)
        .bind(id, family, input.categoryId, input.title, input.defaultUnit, family, actor, family, input.categoryId).run();
      return result.meta.changes === 1 ? id : null;
    },
    async update(family: string, actor: string, id: string, input: RequestItemInput) {
      return (await env.DB.prepare(`UPDATE OR IGNORE request_item SET category_id = ?, title = ?, default_unit = ?
        WHERE family_id = ? AND id = ? AND ${manager}
          AND EXISTS (
            SELECT 1 FROM family_request_category AS selection
            JOIN request_category_catalog AS catalog ON catalog.id = selection.category_id
            WHERE selection.family_id = ? AND selection.category_id = ?
              AND selection.is_selected = 1 AND catalog.is_active = 1
          )`)
        .bind(input.categoryId, input.title, input.defaultUnit, family, id, family, actor, family, input.categoryId).run()).meta.changes === 1;
    },
    async remove(family: string, actor: string, id: string) {
      return (await env.DB.prepare(`DELETE FROM request_item WHERE family_id = ? AND id = ? AND ${manager}
        AND NOT EXISTS (SELECT 1 FROM family_request r WHERE r.family_id = request_item.family_id AND r.item_id = request_item.id)`)
        .bind(family, id, family, actor).run()).meta.changes === 1;
    },
  };
}
