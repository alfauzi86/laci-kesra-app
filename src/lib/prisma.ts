import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  laciKesraPrisma?: PrismaClient;
};

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL belum dikonfigurasi. Hubungkan database PostgreSQL/Prisma Postgres sebelum menjalankan aplikasi.",
    );
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

/**
 * Klien dibuat malas (lazy) agar proses build tidak membutuhkan koneksi
 * database. Instance disimpan di globalThis supaya hot reload saat
 * pengembangan tidak membuka koneksi baru terus-menerus.
 */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.laciKesraPrisma) {
    globalForPrisma.laciKesraPrisma = createPrismaClient();
  }

  return globalForPrisma.laciKesraPrisma;
}
