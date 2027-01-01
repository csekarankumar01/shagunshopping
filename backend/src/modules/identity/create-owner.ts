import type { Tx } from '../../database/database.js';
import { users } from '../../database/schema/index.js';
import { hashPassword } from './secrets.js';

/** The owner is only ever created by a setup script, never by public sign-up. */
export async function createOwner(db: Tx, owner: { name: string; email: string; password: string }) {
  const values = {
    name: owner.name,
    email: owner.email.toLowerCase(),
    passwordHash: await hashPassword(owner.password),
    role: 'owner' as const,
    verifiedAt: new Date(),
  };
  await db.insert(users).values(values).onConflictDoUpdate({ target: users.email, set: values });
}
