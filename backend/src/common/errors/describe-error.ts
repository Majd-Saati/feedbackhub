/**
 * Text for the logs. Prisma puts the values of the failed query, such as email
 * addresses, into its messages, so only the error code and the stack are kept.
 */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (!error.name.startsWith('PrismaClient')) {
    return error.stack ?? error.message;
  }
  const code = 'code' in error ? ` ${String(error.code)}` : '';
  const frames = (error.stack ?? '').match(/^ {4}at .+$/gm) ?? [];
  return [`${error.name}${code}`, ...frames].join('\n');
}
