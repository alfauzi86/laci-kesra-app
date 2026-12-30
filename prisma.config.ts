import "dotenv/config";
import { defineConfig } from "prisma/config";

// The fallback only lets `prisma generate` run before a database is connected.
// Migrations, seeds, and the app always need a real DATABASE_URL.
const fallbackDatabaseUrl =
  "postgresql://postgres:postgres@localhost:5432/laci_kesra";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? fallbackDatabaseUrl,
  },
});
