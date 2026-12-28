import type { AppRole } from '../shared/app-role';
import type { D1Database } from '@cloudflare/workers-types';

export interface Env {
  DB: D1Database;
  APP_ORIGIN: string;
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
  if (!env.DB || !env.APP_ORIGIN || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return false;
  }

  try {
    const origin = new URL(env.APP_ORIGIN);
    return (origin.protocol === 'https:' || origin.protocol === 'http:') &&
      origin.pathname === '/' && !origin.search && !origin.hash;
  } catch {
    return false;
  }
}
