import type { D1Database } from '@cloudflare/workers-types';
import { createUserAdminService } from '../application/user-admin.service';
import { findAppUser, changeAppRole, changeUserStatus, listAppUsers, getUserSummary } from './d1-user.repository';

export function userAdminService(database: D1Database) {
  return createUserAdminService({
    find: id => findAppUser(database, id),
    changeRole: (actor, id, role) => changeAppRole(database, actor, id, role),
    changeStatus: (actor, id, active) => changeUserStatus(database, actor, id, active),
  });
}

import { createUserQueries } from '../application/user-queries.service';
import { listRoleAudit, listStatusAudit } from './d1-user-audit.repository';

export function userQueries(database: D1Database) {
  return createUserQueries({
    list: (pagination, filters) => listAppUsers(database, pagination, filters),
    summary: () => getUserSummary(database),
    roleAudit: () => listRoleAudit(database),
    statusAudit: () => listStatusAudit(database),
  });
}
