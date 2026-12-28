import type { Env } from '../../../env';
import type {
  RequestCategory,
  RequestCategoryCatalogEntry,
} from '../../../../shared/contracts/request-categories';

const member = `EXISTS (SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
 WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1)`;
const manager = member.replace('AND u.is_active', "AND m.role = 'responsible' AND u.is_active");

export function categoryRepository(env: Env) {
  async function listRows(family: string, actor: string) {
    const rows = (
      await env.DB.prepare(
        `SELECT
        catalog.id,
        ? AS familyId,
        coalesce(selection.name_override, catalog.name) AS name,
        catalog.icon_key AS iconKey,
        catalog.is_active AS isActive,
        coalesce(selection.is_selected, 0) AS selected
        FROM request_category_catalog AS catalog
        LEFT JOIN family_request_category AS selection
          ON selection.family_id = ? AND selection.category_id = catalog.id
        WHERE ${member}
        ORDER BY catalog.name COLLATE NOCASE, catalog.id`,
      )
        .bind(family, family, family, actor)
        .all<
          Omit<RequestCategoryCatalogEntry, 'isActive' | 'selected'> & {
            isActive: number;
            selected: number;
          }
        >()
    ).results;
    return rows.map(({ isActive, selected, ...category }) => ({
      ...category,
      isActive: isActive === 1,
      selected: selected === 1,
    }));
  }

  return {
    async list(family: string, actor: string) {
      return (await listRows(family, actor))
        .filter((category) => category.isActive && category.selected)
        .map(({ isActive: _isActive, selected: _selected, ...category }) => category);
    },
    async selectionCatalog(family: string, actor: string) {
      return (await listRows(family, actor)).filter(
        (category) => category.isActive || category.selected,
      );
    },
    async select(family: string, actor: string, id: string) {
      return (
        (
          await env.DB.prepare(
            `INSERT INTO family_request_category
        (family_id, category_id, is_selected)
        SELECT ?, catalog.id, 1
        FROM request_category_catalog AS catalog
        WHERE catalog.id = ? AND catalog.is_active = 1 AND ${manager}
        ON CONFLICT(family_id, category_id)
        DO UPDATE SET is_selected = 1`,
          )
            .bind(family, id, family, actor)
            .run()
        ).meta.changes === 1
      );
    },
    async saveSelection(family: string, actor: string, categoryIds: string[]) {
      const available = (await listRows(family, actor)).filter(
        (category) => category.isActive || category.selected,
      );
      const categoriesById = new Map(available.map((category) => [category.id, category]));
      if (categoryIds.some((id) => !categoriesById.has(id))) return false;

      const statements = [
        env.DB.prepare(
          `UPDATE family_request_category SET is_selected = 0
        WHERE family_id = ? AND is_selected = 1 AND ${manager}`,
        ).bind(family, family, actor),
      ];
      for (const id of categoryIds) {
        const category = categoriesById.get(id);
        if (!category) return false;
        statements.push(
          category.isActive
            ? env.DB.prepare(
                `INSERT INTO family_request_category
        (family_id, category_id, is_selected)
        SELECT ?, catalog.id, 1
        FROM request_category_catalog AS catalog
        WHERE catalog.id = ? AND catalog.is_active = 1 AND ${manager}
        ON CONFLICT(family_id, category_id)
        DO UPDATE SET is_selected = 1`,
              ).bind(family, id, family, actor)
            : env.DB.prepare(
                `UPDATE family_request_category SET is_selected = 1
        WHERE family_id = ? AND category_id = ? AND ${manager}`,
              ).bind(family, id, family, actor),
        );
      }

      const results = await env.DB.batch(statements);
      return results.slice(1).every((result) => result.meta.changes === 1);
    },
    async rename(family: string, actor: string, id: string, name: string) {
      return (
        (
          await env.DB.prepare(
            `UPDATE family_request_category AS selection
        SET name_override = NULLIF(?, (
          SELECT catalog.name FROM request_category_catalog AS catalog
          WHERE catalog.id = selection.category_id
        ))
        WHERE selection.family_id = ? AND selection.category_id = ?
          AND selection.is_selected = 1 AND ${manager}
          AND EXISTS (
            SELECT 1 FROM request_category_catalog AS category
            WHERE category.id = selection.category_id AND category.is_active = 1
          )
          AND NOT EXISTS (
            SELECT 1
            FROM family_request_category AS sibling
            JOIN request_category_catalog AS sibling_catalog
              ON sibling_catalog.id = sibling.category_id
            WHERE sibling.family_id = selection.family_id
              AND sibling.is_selected = 1
              AND sibling.category_id <> selection.category_id
              AND coalesce(sibling.name_override, sibling_catalog.name) = ? COLLATE NOCASE
          )`,
          )
            .bind(name, family, id, family, actor, name)
            .run()
        ).meta.changes === 1
      );
    },
    async remove(family: string, actor: string, id: string) {
      return (
        (
          await env.DB.prepare(
            `UPDATE family_request_category SET is_selected = 0
        WHERE family_id = ? AND category_id = ? AND is_selected = 1 AND ${manager}`,
          )
            .bind(family, id, family, actor)
            .run()
        ).meta.changes === 1
      );
    },
  };
}
