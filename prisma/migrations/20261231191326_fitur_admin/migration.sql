-- CreateEnum
CREATE TYPE "PermintaanStatus" AS ENUM ('PENDING', 'PARTIAL', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PermintaanItemStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'UNFULFILLED');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('IN', 'OUT');

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Permintaan" ADD COLUMN     "catatan" TEXT,
ADD COLUMN     "diputuskanAt" TIMESTAMP(3),
ADD COLUMN     "status" "PermintaanStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "PermintaanItem" ADD COLUMN     "catatan" TEXT,
ADD COLUMN     "jumlahDisetujui" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" "PermintaanItemStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" TEXT NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "itemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "note" TEXT,
    "stockBefore" INTEGER NOT NULL,
    "stockAfter" INTEGER NOT NULL,
    "permintaanItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_permintaanItemId_key" ON "StockMovement"("permintaanItemId");

-- CreateIndex
CREATE INDEX "StockMovement_itemId_idx" ON "StockMovement"("itemId");

-- CreateIndex
CREATE INDEX "StockMovement_date_idx" ON "StockMovement"("date");

-- CreateIndex
CREATE INDEX "StockMovement_type_idx" ON "StockMovement"("type");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_name_key" ON "Employee"("name");

-- CreateIndex
CREATE INDEX "Employee_active_idx" ON "Employee"("active");

-- CreateIndex
CREATE INDEX "Item_active_idx" ON "Item"("active");

-- CreateIndex
CREATE INDEX "Permintaan_status_idx" ON "Permintaan"("status");

-- CreateIndex
CREATE INDEX "PermintaanItem_status_idx" ON "PermintaanItem"("status");

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_permintaanItemId_fkey" FOREIGN KEY ("permintaanItemId") REFERENCES "PermintaanItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
