import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ReviewRow } from "@/types";
import { formatValidationForExport, validationStatusLabel } from "@/lib/validation";

export type ExportRow = Record<string, string>;

export function reviewRowsToExportRows(rows: ReviewRow[]): ExportRow[] {
  return rows.map((r) => {
    const validationText = formatValidationForExport(r.validation);
    const base: ExportRow = {
      row_number: String(r.rowNumber),
      original_url: r.originalUrl,
      selected_channel: r.selectedChannel ?? "",
      utm_source: r.utm.utm_source,
      utm_medium: r.utm.utm_medium,
      utm_campaign: r.utm.utm_campaign,
      utm_content: r.utm.utm_content ?? "",
      utm_term: r.utm.utm_term ?? "",
      final_url: r.finalUrl,
      validation_status: validationStatusLabel(r.validation),
      validation_notes: [validationText, r.notes].filter(Boolean).join(" | "),
    };
    const extra = r.extraColumns ?? {};
    const out = { ...base };
    for (const [k, v] of Object.entries(extra)) {
      if (!(k in out)) out[`extra_${k}`] = v;
    }
    return out;
  });
}

export function exportRowsToCsv(rows: ExportRow[]): string {
  return Papa.unparse(rows, { header: true });
}

export function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadXlsx(filename: string, rows: ExportRow[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "utm_export");
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

