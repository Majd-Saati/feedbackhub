import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// Local settings live in the repository root. Deployed environments set real
// environment variables, which take priority over the file.
config({ path: '../.env', quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node --transpile-only prisma/seed.ts',
  },
  datasource: {
    // Not needed by "prisma generate", which also runs during installation.
    url: process.env.DATABASE_URL ?? '',
  },
});
