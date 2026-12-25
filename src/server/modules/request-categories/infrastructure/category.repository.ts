import type { Env } from "../../../env";
import type { RequestCategory } from "../../../../shared/contracts/request-categories";

const member = `EXISTS (SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
 WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1)`;
const manager = member.replace("AND u.is_active", "AND m.role = 'responsible' AND u.is_active");

export function categoryRepository(env: Env) {
  return {
    async list(family: string, actor: string) {
      return (await env.DB.prepare(`SELECT id, family_id AS familyId, name FROM request_category
        WHERE family_id = ? AND ${member} ORDER BY name`).bind(family, family, actor).all<RequestCategory>()).results;
    },
    async create(family: string, actor: string, name: string) {
      return (await env.DB.prepare(`INSERT OR IGNORE INTO request_category (id, family_id, name)
        SELECT ?, ?, ? WHERE ${manager}`).bind(crypto.randomUUID(), family, name, family, actor).run()).meta.changes === 1;
    },
    async rename(family: string, actor: string, id: string, name: string) {
      return (await env.DB.prepare(`UPDATE OR IGNORE request_category SET name = ?
        WHERE family_id = ? AND id = ? AND ${manager}`).bind(name, family, id, family, actor).run()).meta.changes === 1;
    },
    async remove(family: string, actor: string, id: string) {
      return (await env.DB.prepare(`DELETE FROM request_category WHERE family_id = ? AND id = ? AND ${manager}
        AND NOT EXISTS (SELECT 1 FROM request_item i WHERE i.family_id = request_category.family_id AND i.category_id = request_category.id)`)
        .bind(family, id, family, actor).run()).meta.changes === 1;
    },
  };
}
