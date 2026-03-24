import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ColumnMapping, ImportColumnKey, ParsedRow, RowMetadata } from "@/types";

function cell(row: Record<string, unknown>, header: string | undefined): string {
  if (!header) return "";
  const v = row[header];
  if (v == null) return "";
  return String(v).trim();
}

export type ParseResult = {
  rows: ParsedRow[];
  headers: string[];
  rawRows: Record<string, unknown>[];
};

export function parseCsvText(text: string): { headers: string[]; records: Record<string, unknown>[] } {
  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  if (parsed.errors.length) {
    const fatal = parsed.errors.find((e) => e.type === "Quotes" || e.type === "Delimiter");
    if (fatal) throw new Error(fatal.message);
  }
  const headers = parsed.meta.fields?.map((h) => h.trim()) ?? [];
  return { headers, records: parsed.data.filter((r) => Object.values(r).some((v) => String(v ?? "").trim())) };
}

export function parseXlsxArrayBuffer(buf: ArrayBuffer): { headers: string[]; records: Record<string, unknown>[] } {
  const wb = XLSX.read(buf, { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return { headers: [], records: [] };
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  if (json.length === 0) return { headers: [], records: [] };
  const headers = Object.keys(json[0] ?? {}).map((k) => k.trim());
  return { headers, records: json.filter((r) => Object.values(r).some((v) => String(v ?? "").trim())) };
}

const CANONICAL_HINTS: Partial<Record<ImportColumnKey, RegExp>> = {
  url: /^(url|link|destination|landing|page)$/i,
  campaign_name: /campaign|utm_campaign/i,
  source: /^source$|utm_source/i,
  medium: /^medium$|utm_medium/i,
  content: /content|utm_content/i,
  term: /term|utm_term/i,
  channel: /^channel$/i,
  notes: /note|comment/i,
};

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const used = new Set<string>();
  const pick = (key: ImportColumnKey) => {
    const re = CANONICAL_HINTS[key];
    if (!re) return;
    const hit = headers.find((h) => re.test(h.trim()) && !used.has(h));
    if (hit) {
      used.add(hit);
      return hit;
    }
    return undefined;
  };
  const m: ColumnMapping = {};
  const url =
    headers.find((h) => CANONICAL_HINTS.url!.test(h.trim())) ?? headers[0] ?? "";
  if (url) m.url = url;
  (Object.keys(CANONICAL_HINTS) as ImportColumnKey[]).forEach((k) => {
    if (k === "url") return;
    const v = pick(k);
    if (v) m[k] = v;
  });
  return m;
}

export function mapRecordsToParsedRows(
  records: Record<string, unknown>[],
  mapping: ColumnMapping,
  headers: string[],
): ParseResult {
  const urlCol = mapping.url;
  if (!urlCol) throw new Error("URL column mapping is required.");

  const mappedKeys = new Set(Object.values(mapping).filter(Boolean) as string[]);
  const extraHeaderNames = headers.filter((h) => !mappedKeys.has(h));

  const rows: ParsedRow[] = records.map((rec, idx) => {
    const extra: Record<string, string> = {};
    for (const h of extraHeaderNames) {
      const v = rec[h];
      if (v != null && String(v).trim() !== "") extra[h] = String(v).trim();
    }

    const meta: RowMetadata = {
      campaign_name: cell(rec, mapping.campaign_name) || undefined,
      source: cell(rec, mapping.source) || undefined,
      medium: cell(rec, mapping.medium) || undefined,
      content: cell(rec, mapping.content) || undefined,
      term: cell(rec, mapping.term) || undefined,
      notes: cell(rec, mapping.notes) || undefined,
      channelHint: cell(rec, mapping.channel) || undefined,
    };

    return {
      id: `upload_${idx}`,
      originalUrl: cell(rec, urlCol),
      meta,
      extraColumns: Object.keys(extra).length ? extra : undefined,
    };
  });

  return { rows, headers, rawRows: records };
}
