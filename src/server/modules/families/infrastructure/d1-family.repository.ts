import { eq, sql } from "drizzle-orm";
import { createDb } from "../../../core/db/client";
import type { Env } from "../../../env";
import { familyMember } from "../../memberships/membership.schema";
import { family } from "../family.schema";

export function listUserFamilies(env: Env, userId: string) {
  return createDb(env)
    .select({
      id: family.id,
      name: family.name,
      role: familyMember.role,
      memberCount: sql<number>`(SELECT count(*) FROM family_member AS roster WHERE roster.family_id = ${family.id})`,
    })
    .from(familyMember)
    .innerJoin(family, eq(familyMember.familyId, family.id))
    .where(eq(familyMember.userId, userId))
    .orderBy(family.name, family.id);
}
