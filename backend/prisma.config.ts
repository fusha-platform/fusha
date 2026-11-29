// The Prisma CLI skips its own .env loading when a config file exists, so load it here.
// The connection URL itself is read by the `datasource` block in prisma/schema.prisma (Prisma 6).
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
});
