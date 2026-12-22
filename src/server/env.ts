import type { AppRole } from '../shared/app-role';
import type { D1Database } from '@cloudflare/workers-types';

export interface Env {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
}

export type AppEnv = {
  Bindings: Env;
  Variables: {
    user: { id: string; name: string; email: string; appRole: AppRole; isActive: boolean };
    tenant: { familyId: string; role: 'responsible' | 'member' };
  };
};

export function isAuthConfigured(env: Env) {
  return Boolean(env.DB && env.BETTER_AUTH_SECRET && env.BETTER_AUTH_URL &&
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
