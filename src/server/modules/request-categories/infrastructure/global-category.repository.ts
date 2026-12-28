import type { Env } from '../../../env';
import type {
  CategoryIconKey,
  GlobalRequestCategory,
} from '../../../../shared/contracts/request-categories';

const administrator = `EXISTS (
  SELECT 1 FROM "user" AS actor
  WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
)`;

type GlobalCategoryRow = Omit<GlobalRequestCategory, 'isActive'> & {
  isActive: number;
};

export function globalCategoryRepository(env: Env) {
  return {
    async list(actorId: string) {
      const rows = (
        await env.DB.prepare(
          `SELECT id, name, icon_key AS iconKey, is_active AS isActive
          FROM request_category_catalog
          WHERE ${administrator}
          ORDER BY name COLLATE NOCASE, id`,
        )
          .bind(actorId)
          .all<GlobalCategoryRow>()
      ).results;
      return rows.map(({ isActive, ...category }) => ({
        ...category,
        isActive: isActive === 1,
      }));
    },
    async create(actorId: string, name: string, iconKey: CategoryIconKey) {
      const result = await env.DB.prepare(
        `INSERT OR IGNORE INTO request_category_catalog
        (id, name, icon_key)
        SELECT ?, ?, ? WHERE ${administrator}`,
      )
        .bind(crypto.randomUUID(), name, iconKey, actorId)
        .run();
      return result.meta.changes === 1;
    },
    async update(actorId: string, id: string, name: string, iconKey: CategoryIconKey) {
      const result = await env.DB.prepare(
        `UPDATE OR IGNORE request_category_catalog
        SET name = ?, icon_key = ?
        WHERE id = ? AND is_active = 1 AND ${administrator}`,
      )
        .bind(name, iconKey, id, actorId)
        .run();
      return result.meta.changes === 1;
    },
    async archive(actorId: string, id: string) {
      const result = await env.DB.prepare(
        `UPDATE request_category_catalog
        SET is_active = 0
        WHERE id = ? AND is_active = 1 AND ${administrator}`,
      )
        .bind(id, actorId)
        .run();
      return result.meta.changes === 1;
    },
    async restore(actorId: string, id: string) {
      const result = await env.DB.prepare(
        `UPDATE request_category_catalog
        SET is_active = 1
        WHERE id = ? AND is_active = 0 AND ${administrator}`,
      )
        .bind(id, actorId)
        .run();
      return result.meta.changes === 1;
    },
  };
}
