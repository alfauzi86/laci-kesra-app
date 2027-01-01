-- CreateTable
CREATE TABLE "Unit" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Unit_name_key" ON "Unit"("name");

-- Salin satuan yang sudah dipakai barang menjadi master data.
INSERT INTO "Unit" ("id", "name", "createdAt", "updatedAt")
SELECT
    'unit_' || md5(lower(btrim("unit"))),
    min(btrim("unit")),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Item"
WHERE btrim("unit") <> ''
GROUP BY lower(btrim("unit"));

-- Jaga data lama yang mungkin memiliki satuan kosong.
INSERT INTO "Unit" ("id", "name", "createdAt", "updatedAt")
SELECT 'unit_tanpa_satuan', 'tanpa satuan', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "Item" WHERE btrim("unit") = '')
ON CONFLICT ("id") DO NOTHING;

-- AlterTable
ALTER TABLE "Item" ADD COLUMN "unitId" TEXT;

UPDATE "Item"
SET "unitId" = COALESCE(
    (
        SELECT "id"
        FROM "Unit"
        WHERE lower("Unit"."name") = lower(btrim("Item"."unit"))
        LIMIT 1
    ),
    'unit_tanpa_satuan'
);

ALTER TABLE "Item" ALTER COLUMN "unitId" SET NOT NULL;
ALTER TABLE "Item" DROP COLUMN "unit";

-- CreateIndex
CREATE INDEX "Item_unitId_idx" ON "Item"("unitId");

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
