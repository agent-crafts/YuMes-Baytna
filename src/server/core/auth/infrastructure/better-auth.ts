import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/d1';
import { eq } from 'drizzle-orm';
import { APIError } from 'better-auth/api';

import * as schema from '../../db/auth.schema';
import type { Env } from '../../../env';

export function createAuth(env: Env) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: 'sqlite',
      schema,
    }),
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [user] = await drizzle(env.DB).select({ isActive: schema.user.isActive })
              .from(schema.user).where(eq(schema.user.id, session.userId)).limit(1);
            if (!user?.isActive) throw new APIError('FORBIDDEN', { message: 'ACCOUNT_INACTIVE' });
          },
        },
      },
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    account: {
      accountLinking: { enabled: false },
    },
  });
}
