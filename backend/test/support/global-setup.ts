import { execSync } from 'node:child_process';
import { config } from 'dotenv';

/**
 * Tests use their own database, next to the local one, so they never touch
 * its data. Prisma creates it on the first run.
 */
export default function setUpTestDatabase() {
  config({ path: '../.env', quiet: true });
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env.');
  }
  const url = new URL(process.env.DATABASE_URL);
  if (!url.pathname.endsWith('_test')) url.pathname += '_test';

  process.env.DATABASE_URL = url.toString();
  // The tests are scripts themselves. One suite switches it on.
  process.env.BROWSERS_ONLY = 'false';
  execSync('npx prisma migrate deploy', { stdio: 'pipe' });
}
