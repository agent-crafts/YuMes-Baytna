import type { Env } from "../../../env";
import { createFamilyService } from "../application/family.service";
import { listUserFamilies } from "./d1-family.repository";
import { listMembers, listMembersPage } from "../../memberships";
import * as writes from "./d1-family-management.repository";
export function familyService(env: Env) {
  return createFamilyService({
    list: async id => listUserFamilies(env, id),
    members: async id => listMembers(env, id),
    membersPage: (id, pagination) => listMembersPage(env, id, pagination),
    create: (id, name) => writes.createFamily(env, id, name),
    rename: (id, actor, name) => writes.renameFamily(env, id, actor, name),
    delete: (id, actor) => writes.deleteFamily(env, id, actor),
    exists: id => writes.familyExists(env, id),
    addMember: (id, actor, identifier, role, transfer) =>
      writes.addFamilyMember(env, id, actor, identifier, role, transfer),
    changeRole: (id, actor, user, role, transfer) => writes.changeFamilyRole(env, id, actor, user, role, transfer),
    removeMember: (id, actor, user) => writes.removeFamilyMember(env, id, actor, user),
  });
}
