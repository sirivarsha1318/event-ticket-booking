import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI configuration.
 * Migrations use the direct (non-pooled) Neon connection.
 * Set PRISMA_TARGET=test to point the CLI at the test database.
 */
const url =
  process.env.PRISMA_TARGET === 'test'
    ? process.env.TEST_DIRECT_DATABASE_URL
    : process.env.DIRECT_DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  ...(url ? { datasource: { url } } : {}),
});
