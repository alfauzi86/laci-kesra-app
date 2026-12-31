/*
  Warnings:

  - Added the required column `namaPegawai` to the `Permintaan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Permintaan" ADD COLUMN     "namaPegawai" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Permintaan_namaPegawai_idx" ON "Permintaan"("namaPegawai");
