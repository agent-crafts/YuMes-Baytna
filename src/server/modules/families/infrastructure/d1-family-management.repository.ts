import type { Env } from "../../../env";
import {
  ADD_MEMBER,
  CHANGE_MEMBER_ROLE,
  CREATE_FAMILY,
  CREATE_PARENT,
  CREATE_REQUEST_CATEGORY,
  DELETE_FAMILY,
  FAMILY_EXISTS,
  REMOVE_MEMBER,
  RENAME_FAMILY,
  TRANSFER_MEMBER_RESPONSIBILITY,
  TRANSFER_NEW_MEMBER_RESPONSIBILITY,
} from "../family.sql";

import type { FamilyRole } from "../domain/family";

const DEFAULT_REQUEST_CATEGORIES = [
  "بقالة",
  "عطارة",
  "خضار وفاكهة",
  "لحوم ودواجن",
  "أسماك",
  "ألبان",
  "مخبوزات",
  "منظفات",
  "صيدلية",
] as const;

export async function createFamily(env: Env, userId: string, name: string) {
  const id = crypto.randomUUID();
  const results = await env.DB.batch([
    env.DB.prepare(CREATE_FAMILY).bind(id, name, userId),
    env.DB.prepare(CREATE_PARENT).bind(crypto.randomUUID(), userId, id),
    ...DEFAULT_REQUEST_CATEGORIES.map(category =>
      env.DB.prepare(CREATE_REQUEST_CATEGORY).bind(
        crypto.randomUUID(),
        id,
        category,
        id,
      ),
    ),
  ]);
  // Keep category creation atomic with the family and creator membership.
  return results[0].meta.changes > 0 && results[1].meta.changes === 1
    ? { id, name, role: "responsible" as const }
    : null;
}

export async function renameFamily(
  env: Env,
  familyId: string,
  actorId: string,
  name: string,
) {
  const result = await env.DB.prepare(RENAME_FAMILY)
    .bind(name, familyId, familyId, actorId)
    .run();
  return result.meta.changes === 1;
}

export async function deleteFamily(
  env: Env,
  familyId: string,
  actorId: string,
) {
  const result = await env.DB.prepare(DELETE_FAMILY)
    .bind(familyId, familyId, actorId)
    .run();
  return result.meta.changes === 1;
}

export async function familyExists(env: Env, familyId: string) {
  const result = await env.DB.prepare(FAMILY_EXISTS).bind(familyId).first();
  return result !== null;
}

export async function addFamilyMember(
  env: Env,
  familyId: string,
  actorId: string,
  email: string,
  role: FamilyRole,
  transferResponsibility: boolean,
) {
  if (transferResponsibility) {
    if (role !== "responsible") return false;
    const memberId = crypto.randomUUID();
    const results = await env.DB.batch([
      env.DB.prepare(ADD_MEMBER).bind(
        memberId,
        familyId,
        email,
        familyId,
        actorId,
        familyId,
      ),
      env.DB.prepare(TRANSFER_NEW_MEMBER_RESPONSIBILITY).bind(
        actorId,
        familyId,
        actorId,
        memberId,
        familyId,
        actorId,
        familyId,
        memberId,
      ),
    ]);
    return results[0].meta.changes === 1 && results[1].meta.changes === 2;
  }

  if (role !== "member") return false;
  const result = await env.DB.prepare(ADD_MEMBER)
    .bind(
      crypto.randomUUID(),
      familyId,
      email,
      familyId,
      actorId,
      familyId,
    )
    .run();
  return result.meta.changes === 1;
}

export async function changeFamilyRole(
  env: Env,
  familyId: string,
  actorId: string,
  userId: string,
  role: FamilyRole,
  transferResponsibility: boolean,
) {
  if (transferResponsibility) {
    if (role !== "responsible" || actorId === userId) return false;
    const result = await env.DB.prepare(TRANSFER_MEMBER_RESPONSIBILITY)
      .bind(
        actorId,
        familyId,
        actorId,
        userId,
        familyId,
        actorId,
        familyId,
        userId,
      )
      .run();
    return result.meta.changes === 2;
  }

  if (role !== "member") return false;
  const result = await env.DB.prepare(CHANGE_MEMBER_ROLE)
    .bind(role, familyId, userId, role, role, familyId, actorId, familyId)
    .run();
  return result.meta.changes === 1;
}

export async function removeFamilyMember(
  env: Env,
  familyId: string,
  actorId: string,
  userId: string,
) {
  const result = await env.DB.prepare(REMOVE_MEMBER)
    .bind(familyId, userId, familyId, actorId, familyId)
    .run();
  return result.meta.changes === 1;
}
