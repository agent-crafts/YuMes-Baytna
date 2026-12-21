import { eq } from 'drizzle-orm';
import { createDb } from '../../core/db/client';
import type { Env } from '../../env';
import { familyMember } from '../memberships/membership.schema';
import { family } from './family.schema';

export function listUserFamilies(env: Env, userId: string) {
  return createDb(env)
    .select({ id: family.id, name: family.name, role: familyMember.role })
    .from(familyMember)
    .innerJoin(family, eq(familyMember.familyId, family.id))
    .where(eq(familyMember.userId, userId));
}
