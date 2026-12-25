import { eq } from 'drizzle-orm';
import { createDb } from '../../db/client';
import { user } from '../../db/auth.schema';
import type { Env } from '../../../env';

export async function findAccountState(env: Env, id: string) {
  const [record] = await createDb(env).select({ appRole: user.appRole, isActive: user.isActive })
    .from(user).where(eq(user.id, id)).limit(1);
  return record;
}
