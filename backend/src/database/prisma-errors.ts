import { Prisma } from '../generated/prisma/client';

export const isUniqueViolation = (error: unknown) => hasCode(error, 'P2002');

export const isForeignKeyViolation = (error: unknown) =>
  hasCode(error, 'P2003');

function hasCode(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
