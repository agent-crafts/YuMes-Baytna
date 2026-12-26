import type { Env } from "../../../env";
import {
  ADD_MEMBER_BY_EMAIL,
  ADD_MEMBER_BY_PHONE,
  CHANGE_MEMBER_ROLE,
  CREATE_FAMILY,
  CREATE_PARENT,
  CREATE_REQUEST_CATEGORY,
  DELETE_FAMILY,
  FAMILY_EXISTS,
  FIND_MEMBER_BY_EMAIL,
  FIND_MEMBER_BY_PHONE,
  REMOVE_MEMBER,
  RENAME_FAMILY,
  TRANSFER_MEMBER_RESPONSIBILITY,
  TRANSFER_NEW_MEMBER_RESPONSIBILITY,
} from "../family.sql";

import type {
  AddMemberResult,
  FamilyMemberIdentifier,
  FamilyRole,
} from "../domain/family";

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
  identifier: FamilyMemberIdentifier,
  role: FamilyRole,
  transferResponsibility: boolean,
): Promise<AddMemberResult> {
  if (
    (transferResponsibility && role !== "responsible") ||
    (!transferResponsibility && role !== "member")
  ) {
    return "conflict";
  }

  const findQuery =
    identifier.kind === "email" ? FIND_MEMBER_BY_EMAIL : FIND_MEMBER_BY_PHONE;
  const matches = (
    await env.DB.prepare(findQuery)
      .bind(identifier.value)
      .all<{ id: string }>()
  ).results;

  if (matches.length === 0) return "not_found";
  if (matches.length > 1) return "ambiguous";

  const memberId = crypto.randomUUID();
  const addQuery =
    identifier.kind === "email" ? ADD_MEMBER_BY_EMAIL : ADD_MEMBER_BY_PHONE;
  const addBindings =
    identifier.kind === "email"
      ? [
          memberId,
          familyId,
          matches[0].id,
          identifier.value,
          familyId,
          actorId,
          familyId,
        ]
      : [
          memberId,
          familyId,
          matches[0].id,
          identifier.value,
          identifier.value,
          familyId,
          actorId,
          familyId,
        ];

  if (transferResponsibility) {
    const results = await env.DB.batch([
      env.DB.prepare(addQuery).bind(...addBindings),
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
    return results[0].meta.changes === 1 && results[1].meta.changes === 2
      ? "added"
      : "conflict";
  }

  const result = await env.DB.prepare(addQuery)
    .bind(...addBindings)
    .run();
  return result.meta.changes === 1 ? "added" : "conflict";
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
