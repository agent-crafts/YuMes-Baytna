import type { Env } from "../../../env";
import {
  ADD_MEMBER,
  CHANGE_MEMBER_ROLE,
  CREATE_FAMILY,
  CREATE_PARENT,
  DELETE_FAMILY,
  FAMILY_EXISTS,
  REMOVE_MEMBER,
  RENAME_FAMILY,
} from "../family.sql";

import type { FamilyRole } from "../domain/family";

export async function createFamily(env: Env, userId: string, name: string) {
  const id = crypto.randomUUID();
  const results = await env.DB.batch([
    env.DB.prepare(CREATE_FAMILY).bind(id, name, userId),
    env.DB.prepare(CREATE_PARENT).bind(crypto.randomUUID(), userId, id),
  ]);
  // Family insertion also seeds default categories through a database trigger.
  // D1 may count those writes in its metadata; the creator membership is the
  // authoritative success indicator for this atomic batch.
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
) {
  const result = await env.DB.prepare(ADD_MEMBER)
    .bind(
      crypto.randomUUID(),
      familyId,
      role,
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
) {
  const result = await env.DB.prepare(CHANGE_MEMBER_ROLE)
    .bind(role, familyId, userId, role, familyId, actorId, familyId)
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
