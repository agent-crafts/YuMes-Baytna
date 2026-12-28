import type { Pagination } from '../../../../shared/pagination';
import type { AppRole } from '../../../../shared/app-role';

export type UserFilters = { search?: string; role?: AppRole; active?: boolean };
export interface UserQueryRepository<T extends object, S> {
  list(pagination: Pagination, filters: UserFilters): Promise<T>;
  summary(): Promise<S>;
}

export function createUserQueries<T extends object, S>(repository: UserQueryRepository<T, S>) {
  return {
    async list(pagination: Pagination, filters: UserFilters) {
      const result = await repository.list(pagination, filters);
      const summary = await repository.summary();
      return { ...result, summary };
    },
  };
}
