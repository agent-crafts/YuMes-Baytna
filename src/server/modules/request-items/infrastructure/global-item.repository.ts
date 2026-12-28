import type { Env } from '../../../env';
import type {
  GlobalRequestItem,
  RequestItemInput,
} from '../../../../shared/contracts/request-items';

const administrator = `EXISTS (
  SELECT 1 FROM "user" AS actor
  WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
)`;

type GlobalItemRow = Omit<GlobalRequestItem, 'isActive'> & {
  isActive: number;
};

export function globalItemRepository(env: Env) {
  return {
    async list(actorId: string) {
      const rows = (
        await env.DB.prepare(
          `SELECT item.id, item.category_id AS categoryId, category.name AS categoryName,
            item.title, item.default_unit AS defaultUnit, item.is_active AS isActive
          FROM request_item_catalog AS item
          JOIN request_category_catalog AS category ON category.id = item.category_id
          WHERE ${administrator}
          ORDER BY category.name COLLATE NOCASE, item.title COLLATE NOCASE, item.id`,
        )
          .bind(actorId)
          .all<GlobalItemRow>()
      ).results;
      return rows.map(({ isActive, ...item }) => ({
        ...item,
        isActive: isActive === 1,
      }));
    },
    async create(actorId: string, input: RequestItemInput) {
      const result = await env.DB.prepare(
        `INSERT OR IGNORE INTO request_item_catalog
          (id, category_id, title, default_unit)
        SELECT ?, ?, ?, ? WHERE ${administrator}
          AND EXISTS (
            SELECT 1 FROM request_category_catalog
            WHERE id = ? AND is_active = 1
          )`,
      )
        .bind(
          crypto.randomUUID(),
          input.categoryId,
          input.title,
          input.defaultUnit,
          actorId,
          input.categoryId,
        )
        .run();
      return result.meta.changes === 1;
    },
    async update(actorId: string, id: string, input: RequestItemInput) {
      const result = await env.DB.prepare(
        `UPDATE OR IGNORE request_item_catalog
        SET title = ?, default_unit = ?
        WHERE id = ? AND category_id = ? AND is_active = 1 AND ${administrator}
          AND EXISTS (
            SELECT 1 FROM request_category_catalog
            WHERE id = request_item_catalog.category_id AND is_active = 1
          )`,
      )
        .bind(input.title, input.defaultUnit, id, input.categoryId, actorId)
        .run();
      return result.meta.changes === 1;
    },
    async archive(actorId: string, id: string) {
      const result = await env.DB.prepare(
        `UPDATE request_item_catalog
        SET is_active = 0
        WHERE id = ? AND is_active = 1 AND ${administrator}`,
      )
        .bind(id, actorId)
        .run();
      return result.meta.changes === 1;
    },
    async restore(actorId: string, id: string) {
      const result = await env.DB.prepare(
        `UPDATE request_item_catalog
        SET is_active = 1
        WHERE id = ? AND is_active = 0 AND ${administrator}
          AND EXISTS (
            SELECT 1 FROM request_category_catalog
            WHERE id = request_item_catalog.category_id AND is_active = 1
          )`,
      )
        .bind(id, actorId)
        .run();
      return result.meta.changes === 1;
    },
  };
}
