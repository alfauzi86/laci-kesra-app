-- AlterTable
ALTER TABLE "Permintaan" ADD COLUMN     "diputuskanOleh" TEXT;

-- AlterTable
ALTER TABLE "PermintaanItem" ADD COLUMN     "diputuskanOleh" TEXT;

-- CreateTable
CREATE TABLE "AppSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "instansi" TEXT NOT NULL DEFAULT 'Bagian Kesejahteraan Rakyat',
    "alamat" TEXT,
    "telepon" TEXT,
    "email" TEXT,
    "penandatangan" TEXT,
    "jabatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);
