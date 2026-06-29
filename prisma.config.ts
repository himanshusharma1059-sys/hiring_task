import { defineConfig } from 'prisma/config';
import 'dotenv/config';

// Fallback to a placeholder URL during build/generation if DATABASE_URL is not set
const databaseUrl = process.env.DATABASE_URL || 'postgresql://catalog_user:catalog_password@localhost:5432/saas_catalog?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: databaseUrl,
  },
});
