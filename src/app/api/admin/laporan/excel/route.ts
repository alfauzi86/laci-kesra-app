import ExcelJS from "exceljs";
import { getAdminSession } from "@/lib/auth/session";
import { getReportData } from "@/lib/admin/queries/reports";
import { parseReportQuery } from "@/lib/admin/report-params";
import { formatDateId } from "@/lib/admin/shared";

function dateToIso(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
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

function setWidths(sheet: ExcelJS.Worksheet, widths: number[]) {
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });
}

export async function GET(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return new Response("Akses ditolak. Silakan masuk sebagai admin.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const url = new URL(request.url);
  const query = parseReportQuery(url.searchParams);
  const report = await getReportData(query);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LACI KESRA";
  workbook.title = `${report.title} - ${formatDateId(report.query.dari)} s.d. ${formatDateId(report.query.sampai)}`;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(
    query.type === "stok"
      ? "Stok"
      : query.type === "masuk"
        ? "Barang Masuk"
        : query.type === "keluar"
          ? "Barang Keluar"
          : "Permintaan",
  );

  const lastCol = query.type === "stok" ? 7 : query.type === "permintaan" ? 8 : 9;
  sheet.mergeCells(1, 1, 1, lastCol);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = "LACI KESRA — BAGIAN KESEJAHTERAAN RAKYAT";
  titleCell.font = { bold: true, size: 11, color: { argb: "FF0968F6" } };

  sheet.mergeCells(2, 1, 2, lastCol);
  const reportTitleCell = sheet.getCell(2, 1);
  reportTitleCell.value = report.title;
  reportTitleCell.font = { bold: true, size: 16, color: { argb: "FF171717" } };

  sheet.mergeCells(3, 1, 3, lastCol);
  const periodCell = sheet.getCell(3, 1);
  periodCell.value =
    query.type === "stok"
      ? `Per tanggal ${formatDateId(dateToIso(new Date()))}`
      : `Periode ${formatDateId(report.query.dari)} s.d. ${formatDateId(report.query.sampai)}${
          report.categoryName ? ` — Kategori: ${report.categoryName}` : ""
        }`;
  periodCell.font = { size: 10, color: { argb: "FF525252" } };

  const headerRowNumber = 5;

  if (report.data.type === "stok") {
    setWidths(sheet, [14, 38, 26, 10, 12, 12, 14]);
    const header = sheet.getRow(headerRowNumber);
    header.values = [
      "Kode",
      "Nama Barang",
      "Kategori",
      "Satuan",
      "Stok",
      "Minimum",
      "Status",
    ];
    styleHeader(header);

    for (const row of report.data.rows) {
      const excelRow = sheet.addRow([
        row.code,
        row.name,
        row.category,
        row.unit,
        row.stock,
        row.minimumStock,
        `${row.status === "tersedia" ? "Tersedia" : row.status === "menipis" ? "Menipis" : "Habis"}${row.active ? "" : " (nonaktif)"}`,
      ]);
      excelRow.alignment = { vertical: "middle" };
    }

    sheet.addRow([]);
    const summaryRows: Array<[string, string | number]> = [
      ["Total barang", report.data.summary.totalItems],
      ["Barang aktif", report.data.summary.activeItems],
      ["Tersedia", report.data.summary.available],
      ["Menipis", report.data.summary.low],
      ["Habis", report.data.summary.out],
      ["Total stok", report.data.summary.totalStock],
    ];
    for (const [label, value] of summaryRows) {
      const row = sheet.addRow([label, value]);
      row.getCell(1).font = { bold: true };
    }
  } else if (report.data.type === "permintaan") {
    setWidths(sheet, [20, 14, 24, 12, 14, 14, 18, 36]);
    const header = sheet.getRow(headerRowNumber);
    header.values = [
      "Nomor",
      "Tanggal",
      "Pegawai",
      "Jumlah Barang",
      "Total Diminta",
      "Total Disetujui",
      "Status",
      "Catatan",
    ];
    styleHeader(header);

    for (const row of report.data.rows) {
      sheet.addRow([
        row.nomor,
        dateToIso(row.tanggal),
        row.namaPegawai,
        row.itemCount,
        row.totalDiminta,
        row.totalDisetujui,
        row.status === "PENDING"
          ? "Menunggu"
          : row.status === "PARTIAL"
            ? "Diproses sebagian"
            : row.status === "APPROVED"
              ? "Disetujui"
              : "Ditolak",
        row.catatan ?? "-",
      ]);
    }

    sheet.addRow([]);
    const summaryRows: Array<[string, string | number]> = [
      ["Total permintaan", report.data.summary.total],
      ["Menunggu", report.data.summary.pending],
      ["Diproses sebagian", report.data.summary.partial],
      ["Disetujui", report.data.summary.approved],
      ["Ditolak", report.data.summary.rejected],
      ["Total diminta", report.data.summary.totalDiminta],
      ["Total disetujui", report.data.summary.totalDisetujui],
    ];
    for (const [label, value] of summaryRows) {
      const row = sheet.addRow([label, value]);
      row.getCell(1).font = { bold: true };
    }
  } else {
    setWidths(sheet, [14, 14, 34, 24, 12, 12, 12, 34, 20]);
    const header = sheet.getRow(headerRowNumber);
    header.values = [
      "Tanggal",
      "Kode",
      "Nama Barang",
      "Kategori",
      "Jumlah",
      "Satuan",
      "Stok Sebelum",
      "Stok Sesudah",
      "Keterangan",
    ];
    styleHeader(header);

    // Referensi permintaan digabung ke keterangan agar kolom tetap ringkas.
    for (const row of report.data.rows) {
      const description = [
        row.note ?? "-",
        row.reference ? `Ref: ${row.reference}` : null,
      ]
        .filter(Boolean)
        .join(" | ");
      sheet.addRow([
        dateToIso(row.date),
        row.code,
        row.name,
        row.category,
        row.quantity,
        row.unit,
        row.stockBefore,
        row.stockAfter,
        description,
      ]);
    }

    sheet.addRow([]);
    const summaryRows: Array<[string, string | number]> = [
      ["Total transaksi", report.data.summary.totalTransactions],
      ["Total jumlah", report.data.summary.totalQuantity],
      ["Jenis barang", report.data.summary.itemCount],
    ];
    for (const [label, value] of summaryRows) {
      const row = sheet.addRow([label, value]);
      row.getCell(1).font = { bold: true };
    }
  }

  // Terapkan format angka ribuan pada kolom numerik yang relevan.
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;
    row.eachCell((cell) => {
      if (typeof cell.value === "number") {
        cell.numFmt = "#,##0";
      }
    });
  });

  // Header tabel tetap terlihat saat digulir.
  sheet.views = [{ state: "frozen", ySplit: headerRowNumber }];

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `laporan-${query.type}-${report.query.dari}_${report.query.sampai}.xlsx`;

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
