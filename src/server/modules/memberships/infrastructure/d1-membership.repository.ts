import { and, asc, count, eq, sql } from 'drizzle-orm';
import { createDb } from '../../../core/db/client';
import type { Env } from '../../../env';
import { user } from '../../../core/db/auth.schema';
import { familyMember } from '../membership.schema';
import type { FamilyMembersPageResponse } from '../../../../shared/contracts/families';
import { resolvePagination, type Pagination } from '../../../../shared/pagination';

const memberName = sql<string>`coalesce(nullif(trim(${user.displayName}), ''), ${user.name})`;

export async function findMembership(env: Env, familyId: string, userId: string) {
  const rows = await createDb(env).select({ role: familyMember.role })
    .from(familyMember)
    .where(and(eq(familyMember.familyId, familyId), eq(familyMember.userId, userId)))
    .limit(1);
  return rows[0];
}

export function listMembers(env: Env, familyId: string) {
  return createDb(env)
    .select({ userId: user.id, name: memberName, role: familyMember.role })
    .from(familyMember)
    .innerJoin(user, eq(familyMember.userId, user.id))
    .where(eq(familyMember.familyId, familyId));
}

export async function listMembersPage(
  env: Env,
  familyId: string,
  request: Pagination,
): Promise<FamilyMembersPageResponse> {
  const db = createDb(env);
  const [countRow] = await db
    .select({
      total: count(),
      responsibleCount: sql<number>`count(case when ${familyMember.role} = 'responsible' then 1 end)`,
    })
    .from(familyMember)
    .innerJoin(user, eq(familyMember.userId, user.id))
    .where(eq(familyMember.familyId, familyId));
  const { offset, ...pagination } = resolvePagination(request, countRow.total);
  const members = await db
    .select({ userId: user.id, name: memberName, role: familyMember.role })
    .from(familyMember)
    .innerJoin(user, eq(familyMember.userId, user.id))
    .where(eq(familyMember.familyId, familyId))
    .orderBy(asc(memberName), asc(user.id))
    .limit(pagination.pageSize)
    .offset(offset);
  return { members, pagination, responsibleCount: countRow.responsibleCount };
}
