import ExcelJS from "exceljs";
import { getAdminSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/prisma";

function dateStamp(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0968F6" },
  };
  row.alignment = { vertical: "middle", horizontal: "left" };
}

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return new Response("Akses ditolak. Silakan masuk sebagai admin.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const prisma = getPrisma();
  const [items, categories, units, employees] = await Promise.all([
    prisma.item.findMany({
      orderBy: [{ category: { name: "asc" } }, { code: "asc" }],
      select: {
        code: true,
        name: true,
        stock: true,
        minimumStock: true,
        active: true,
        unit: { select: { name: true } },
        category: { select: { name: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true, _count: { select: { items: true } } },
    }),
    prisma.unit.findMany({
      orderBy: { name: "asc" },
      select: { name: true, _count: { select: { items: true } } },
    }),
    prisma.employee.findMany({
      orderBy: { name: "asc" },
      select: { name: true, active: true },
    }),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LACI KESRA";
  workbook.title = `Data Master LACI KESRA ${dateStamp()}`;
  workbook.created = new Date();

  const itemSheet = workbook.addWorksheet("Barang");
  itemSheet.columns = [
    { header: "kode", key: "code", width: 16 },
    { header: "nama", key: "name", width: 38 },
    { header: "kategori", key: "category", width: 26 },
    { header: "satuan", key: "unit", width: 12 },
    { header: "stok", key: "stock", width: 12 },
    { header: "stok_minimum", key: "minimumStock", width: 14 },
    { header: "aktif", key: "active", width: 10 },
  ];
  styleHeader(itemSheet.getRow(1));
  for (const item of items) {
    itemSheet.addRow({
      code: item.code,
      name: item.name,
      category: item.category.name,
      unit: item.unit.name,
      stock: item.stock,
      minimumStock: item.minimumStock,
      active: item.active ? "Ya" : "Tidak",
    });
  }
  itemSheet.views = [{ state: "frozen", ySplit: 1 }];

  const categorySheet = workbook.addWorksheet("Kategori");
  categorySheet.columns = [
    { header: "nama", key: "name", width: 32 },
    { header: "slug", key: "slug", width: 28 },
    { header: "jumlah_barang", key: "count", width: 16 },
  ];
  styleHeader(categorySheet.getRow(1));
  for (const category of categories) {
    categorySheet.addRow({
      name: category.name,
      slug: category.slug,
      count: category._count.items,
    });
  }

  const unitSheet = workbook.addWorksheet("Satuan");
  unitSheet.columns = [
    { header: "nama", key: "name", width: 24 },
    { header: "jumlah_barang", key: "count", width: 16 },
  ];
  styleHeader(unitSheet.getRow(1));
  for (const unit of units) {
    unitSheet.addRow({ name: unit.name, count: unit._count.items });
  }

  const employeeSheet = workbook.addWorksheet("Pegawai");
  employeeSheet.columns = [
    { header: "nama", key: "name", width: 36 },
    { header: "aktif", key: "active", width: 10 },
  ];
  styleHeader(employeeSheet.getRow(1));
  for (const employee of employees) {
    employeeSheet.addRow({
      name: employee.name,
      active: employee.active ? "Ya" : "Tidak",
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `data-master-laci-kesra-${dateStamp()}.xlsx`;

  return new Response(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
