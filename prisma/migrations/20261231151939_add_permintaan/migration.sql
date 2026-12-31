-- CreateTable
CREATE TABLE "Permintaan" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tanggal" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Permintaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PermintaanItem" (
    "id" TEXT NOT NULL,
    "permintaanId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PermintaanItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Permintaan_nomor_key" ON "Permintaan"("nomor");

-- CreateIndex
CREATE INDEX "Permintaan_tanggal_idx" ON "Permintaan"("tanggal");

-- CreateIndex
CREATE INDEX "PermintaanItem_itemId_idx" ON "PermintaanItem"("itemId");

-- CreateIndex
CREATE UNIQUE INDEX "PermintaanItem_permintaanId_itemId_key" ON "PermintaanItem"("permintaanId", "itemId");

-- AddForeignKey
ALTER TABLE "PermintaanItem" ADD CONSTRAINT "PermintaanItem_permintaanId_fkey" FOREIGN KEY ("permintaanId") REFERENCES "Permintaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PermintaanItem" ADD CONSTRAINT "PermintaanItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
