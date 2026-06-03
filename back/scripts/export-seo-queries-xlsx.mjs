/**
 * Exports 5000 SEO queries to a styled Excel workbook.
 * Run from repo root: node back/scripts/export-seo-queries-xlsx.mjs
 */
import ExcelJS from "exceljs";
import { writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { clusters, TARGET_TOTAL, buildAllSections } from "./seo-queries-core.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "..", "SEO-queries-5000.xlsx");

const HEADER_FILL = "FF1E3A5F";
const HEADER_FONT = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
const ACCENT_FILL = "FFF0F4FA";
const TITLE_FILL = "FFE8EEF7";

function styleHeaderRow(row, worksheet, options = { freeze: true }) {
  row.height = 22;
  row.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: HEADER_FILL },
    };
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", wrapText: true };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
    };
  });
  if (options.freeze) {
    worksheet.views = [{ state: "frozen", ySplit: row.number }];
  }
}

async function main() {
  const allSections = buildAllSections();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Ginosyan SEO export";
  workbook.created = new Date();

  // --- Sheet: Overview ---
  const overview = workbook.addWorksheet("Overview", {
    properties: { tabColor: { argb: "FF5B7FD9" } },
  });
  overview.columns = [
    { width: 6 },
    { width: 26 },
    { width: 36 },
    { width: 28 },
    { width: 12 },
  ];

  overview.mergeCells("A1:E1");
  const title = overview.getCell("A1");
  title.value = "Ginosyan's — SEO հարցումների բազա (5000)";
  title.font = { size: 16, bold: true, color: { argb: "FF1E3A5F" } };
  title.alignment = { vertical: "middle", horizontal: "center" };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: TITLE_FILL },
  };
  overview.getRow(1).height = 36;

  overview.mergeCells("A3:E3");
  const sub = overview.getCell("A3");
  sub.value =
    "Կատեգորիաների քարտեզ և հարցումների քանակը ըստ կլաստերի։ Մանրամասն հարցումները տես «All queries» թերթում։";
  sub.font = { size: 11, italic: true };
  sub.alignment = { wrapText: true };

  const hRow = overview.getRow(5);
  hRow.values = ["#", "Cluster ID", "Կատեգորիա (ՀՅ)", "Category (EN)", "Քանակ"];
  styleHeaderRow(hRow, overview);

  let r = 6;
  clusters.forEach((c, i) => {
    const count =
      allSections.find((s) => s.cluster.id === c.id)?.queries.length ?? 0;
    const row = overview.getRow(r);
    row.values = [i + 1, c.id, c.nameHy, c.nameEn, count];
    row.eachCell((cell, col) => {
      cell.alignment = { vertical: "middle", wrapText: true };
      if (r % 2 === 0 && col <= 5) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: ACCENT_FILL },
        };
      }
    });
    r++;
  });

  const totalRow = overview.getRow(r + 1);
  totalRow.values = [
    "",
    "",
    "",
    "Ընդհանուր հարցումներ",
    allSections.reduce((a, s) => a + s.queries.length, 0),
  ];
  totalRow.font = { bold: true };
  totalRow.getCell(5).alignment = { horizontal: "right" };

  // --- Sheet: All queries ---
  const sheet = workbook.addWorksheet("All queries", {
    properties: { tabColor: { argb: "FF3D7C47" } },
  });
  sheet.columns = [
    { key: "idx", width: 8 },
    { key: "clusterId", width: 22 },
    { key: "nameHy", width: 36 },
    { key: "nameEn", width: 22 },
    { key: "query", width: 62 },
  ];

  const header = sheet.getRow(1);
  header.values = ["#", "Cluster ID", "Կատեգորիա", "Category (EN)", "Որոնման հարցում"];
  styleHeaderRow(header, sheet);
  sheet.autoFilter = { from: "A1", to: "E1" };

  let globalIdx = 1;
  for (const s of allSections) {
    const c = s.cluster;
    for (const q of s.queries) {
      const row = sheet.addRow({
        idx: globalIdx,
        clusterId: c.id,
        nameHy: c.nameHy,
        nameEn: c.nameEn,
        query: q,
      });
      row.height = 18;
      row.getCell(5).alignment = { vertical: "top", wrapText: true };
      if (globalIdx % 2 === 0) {
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: ACCENT_FILL },
          };
        });
      }
      globalIdx++;
    }
  }

  // --- Sheet: By cluster (optional compact view) ---
  const byCluster = workbook.addWorksheet("By cluster", {
    properties: { tabColor: { argb: "FFB8860B" } },
  });
  byCluster.columns = [
    { width: 8 },
    { width: 22 },
    { width: 36 },
    { width: 22 },
    { width: 62 },
  ];
  let cr = 1;
  for (const s of allSections) {
    const c = s.cluster;
    byCluster.mergeCells(`A${cr}:E${cr}`);
    const sec = byCluster.getCell(cr, 1);
    sec.value = `${c.nameHy}  —  ${c.nameEn}  (${s.queries.length})`;
    sec.font = { bold: true, size: 12, color: { argb: "FF1E3A5F" } };
    sec.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: TITLE_FILL },
    };
    sec.alignment = { vertical: "middle" };
    byCluster.getRow(cr).height = 26;
    cr++;

    const hr = byCluster.getRow(cr);
    hr.values = ["#", "Cluster ID", "Կատեգորիա", "Category (EN)", "Որոնման հարցում"];
    styleHeaderRow(hr, byCluster, { freeze: false });
    cr++;

    let local = 1;
    for (const q of s.queries) {
      const row = byCluster.getRow(cr);
      row.values = [local, c.id, c.nameHy, c.nameEn, q];
      row.getCell(5).alignment = { wrapText: true, vertical: "top" };
      if (local % 2 === 0) {
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: ACCENT_FILL },
          };
        });
      }
      local++;
      cr++;
    }
    cr += 1;
  }

  const buf = await workbook.xlsx.writeBuffer();
  writeFileSync(OUT, Buffer.from(buf));
  const total = allSections.reduce((a, s) => a + s.queries.length, 0);
  console.log("Wrote", OUT);
  console.log("Total queries:", total, "/ expected", TARGET_TOTAL);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
