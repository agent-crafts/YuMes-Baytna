import { and, eq } from 'drizzle-orm';
import { createDb } from '../../../core/db/client';
import type { Env } from '../../../env';
import { user } from '../../../core/db/auth.schema';
import { familyMember } from '../membership.schema';

export async function findMembership(env: Env, familyId: string, userId: string) {
  const rows = await createDb(env).select({ role: familyMember.role })
    .from(familyMember)
    .where(and(eq(familyMember.familyId, familyId), eq(familyMember.userId, userId)))
    .limit(1);
  return rows[0];
}

export function listMembers(env: Env, familyId: string) {
  return createDb(env)
    .select({ userId: user.id, name: user.name, role: familyMember.role })
    .from(familyMember)
    .innerJoin(user, eq(familyMember.userId, user.id))
    .where(eq(familyMember.familyId, familyId));
}
