import ExcelJS from "exceljs";
import { getAdminSession } from "@/lib/auth/session";
import { getReportData } from "@/lib/admin/queries/reports";
import { getAppSetting } from "@/lib/admin/queries/settings";
import { parseReportQuery } from "@/lib/admin/report-params";
import {
  formatDateId,
  PERMINTAAN_ITEM_STATUS_LABEL,
  PERMINTAAN_STATUS_LABEL,
} from "@/lib/admin/shared";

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
  const [report, setting] = await Promise.all([
    getReportData(query),
    getAppSetting(),
  ]);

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

  const lastCol = query.type === "stok" ? 7 : query.type === "permintaan" ? 12 : 9;
  sheet.mergeCells(1, 1, 1, lastCol);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = `LACI KESRA — ${setting.instansi.toUpperCase()}`;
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

  const contactLine = [setting.alamat, setting.telepon, setting.email]
    .filter(Boolean)
    .join(" · ");
  if (contactLine) {
    sheet.mergeCells(4, 1, 4, lastCol);
    const contactCell = sheet.getCell(4, 1);
    contactCell.value = contactLine;
    contactCell.font = { size: 9, color: { argb: "FF737373" } };
  }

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
    setWidths(sheet, [20, 12, 24, 18, 14, 30, 22, 10, 12, 12, 16, 30]);
    const header = sheet.getRow(headerRowNumber);
    header.values = [
      "Nomor",
      "Tanggal",
      "Pegawai",
      "Status Permintaan",
      "Kode Barang",
      "Nama Barang",
      "Kategori",
      "Satuan",
      "Diminta",
      "Disetujui",
      "Status Barang",
      "Catatan",
    ];
    styleHeader(header);

    // Rincian per barang: satu baris untuk setiap barang dalam permintaan.
    for (const row of report.data.rows) {
      const base = [
        row.nomor,
        dateToIso(row.tanggal),
        row.namaPegawai,
        PERMINTAAN_STATUS_LABEL[row.status],
      ];

      if (row.items.length === 0) {
        sheet.addRow([
          ...base,
          "-",
          "-",
          "-",
          "-",
          0,
          0,
          "-",
          row.catatan ?? "-",
        ]);
        continue;
      }

      for (const item of row.items) {
        sheet.addRow([
          ...base,
          item.code,
          item.name,
          item.category,
          item.unit,
          item.jumlah,
          item.jumlahDisetujui,
          PERMINTAAN_ITEM_STATUS_LABEL[item.status],
          [row.catatan, item.catatan].filter(Boolean).join(" | ") || "-",
        ]);
      }
    }

    sheet.addRow([]);
    const summaryRows: Array<[string, string | number]> = [
      ["Total permintaan", report.data.summary.total],
      ["Menunggu", report.data.summary.pending],
      ["Diproses sebagian", report.data.summary.partial],
      ["Disetujui", report.data.summary.approved],
      ["Ditolak", report.data.summary.rejected],
      ["Dibatalkan", report.data.summary.cancelled],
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

  if (setting.penandatangan) {
    sheet.addRow([]);
    sheet.addRow([setting.jabatan || "Penanggung Jawab", setting.penandatangan]);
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
