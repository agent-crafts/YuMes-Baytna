import type { Env } from "../../../env";
import { createFamilyService } from "../application/family.service";
import { listUserFamilies } from "./d1-family.repository";
import { listMembers } from "../../memberships";
import * as writes from "./d1-family-management.repository";
export function familyService(env: Env) {
  return createFamilyService({
    list: async id => listUserFamilies(env, id),
    members: async id => listMembers(env, id),
    create: (id, name) => writes.createFamily(env, id, name),
    rename: (id, actor, name) => writes.renameFamily(env, id, actor, name),
    delete: (id, actor) => writes.deleteFamily(env, id, actor),
    exists: id => writes.familyExists(env, id),
    addMember: (id, actor, email, role) => writes.addFamilyMember(env, id, actor, email, role),
    changeRole: (id, actor, user, role) => writes.changeFamilyRole(env, id, actor, user, role),
    removeMember: (id, actor, user) => writes.removeFamilyMember(env, id, actor, user),
  });
}
