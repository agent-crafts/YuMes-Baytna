import type { Pagination } from '../../../../shared/pagination';
import type { AppRole } from '../../../../shared/app-role';

export type UserFilters = { search?: string; role?: AppRole; active?: boolean };
export interface UserQueryRepository<T extends object, S, R, A> {
  list(pagination: Pagination, filters: UserFilters): Promise<T>;
  summary(): Promise<S>;
  roleAudit(): Promise<R>;
  statusAudit(): Promise<A>;
}

export function createUserQueries<T extends object, S, R, A>(repository: UserQueryRepository<T, S, R, A>) {
  return {
    async list(pagination: Pagination, filters: UserFilters) {
      const result = await repository.list(pagination, filters);
      const summary = await repository.summary();
      return { ...result, summary };
    },
    roleAudit: () => repository.roleAudit(),
    statusAudit: () => repository.statusAudit(),
  };
}
