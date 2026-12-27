import type { Prisma } from '../generated/prisma/client';

/** Each kind of lock has its own number, so they never block each other. */
export enum LockKind {
  Settings = 1,
  Submission = 2,
  Comment = 3,
}

/**
 * Makes transactions that use the same kind and name take turns. PostgreSQL
 * releases the lock when the transaction ends.
 */
export async function takeTurns(
  tx: Prisma.TransactionClient,
  kind: LockKind,
  name = '',
): Promise<void> {
  await tx.$executeRaw`
    SELECT pg_advisory_xact_lock(${kind}::int, hashtext(${name}))`;
}
