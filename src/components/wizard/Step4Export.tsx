"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/appStore";
import {
  downloadTextFile,
  downloadXlsx,
  exportRowsToCsv,
  reviewRowsToExportRows,
} from "@/lib/exporters";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function Step4Export() {
  const reviewRows = useAppStore((s) => s.reviewRows);

  const rows = reviewRowsToExportRows(reviewRows);

  const onCsv = () => {
    if (!rows.length) {
      toast.error("Nothing to export.");
      return;
    }
    const csv = exportRowsToCsv(rows);
    downloadTextFile(`utm_export_${Date.now()}.csv`, csv, "text/csv;charset=utf-8;");
    toast.success("CSV downloaded");
  };

  const onXlsx = () => {
    if (!rows.length) {
      toast.error("Nothing to export.");
      return;
    }
    downloadXlsx(`utm_export_${Date.now()}.xlsx`, rows);
    toast.success("Excel file downloaded");
  };

  const errCount = reviewRows.filter((r) => r.validation.level === "error").length;
  const warnCount = reviewRows.filter((r) => r.validation.level === "warning").length;
  const attentionRows = reviewRows.filter((r) => r.validation.level !== "ok");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Export for stakeholders</CardTitle>
        <CardDescription>
          Download reviewed rows with original URL, channel, UTM fields, final tagged URL, and validation summary.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Rows</p>
            <p className="text-2xl font-semibold">{reviewRows.length}</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Warnings</p>
            <p className="text-2xl font-semibold text-amber-700">{warnCount}</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Errors</p>
            <p className="text-2xl font-semibold text-red-700">{errCount}</p>
          </div>
        </div>
        {attentionRows.length > 0 && (
          <div
            className={cn(
              "rounded-lg border p-4 text-sm",
              errCount > 0 && "border-red-200 bg-red-50/80 text-red-950",
              errCount === 0 && warnCount > 0 && "border-amber-200 bg-amber-50/80 text-amber-950",
            )}
          >
            <p className="font-semibold">
              {errCount > 0 ? "Fix errors before relying on exports" : "Review warnings before sharing"}
            </p>
            <p className="mt-1 text-xs opacity-90">
              Each item below states what is wrong and what to change. The same text is included in the{" "}
              <span className="font-mono">validation_notes</span> column when you download CSV or Excel.
            </p>
            <ul className="mt-3 max-h-48 space-y-3 overflow-y-auto text-xs">
              {attentionRows.map((r) => (
                <li key={r.id} className="border-t border-black/10 pt-2 first:border-t-0 first:pt-0">
                  <span className="font-semibold">Row {r.rowNumber}</span>
                  <span
                    className={cn(
                      "ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                      r.validation.level === "error" && "bg-red-200 text-red-900",
                      r.validation.level === "warning" && "bg-amber-200 text-amber-900",
                    )}
                  >
                    {r.validation.level}
                  </span>
                  <ul className="mt-1.5 space-y-2">
                    {r.validation.findings.map((f, i) => (
                      <li key={`${r.id}-f-${i}`}>
                        <p className="font-medium">{f.issue}</p>
                        <p className="mt-0.5 text-[11px] opacity-90">
                          <span className="font-semibold">Fix: </span>
                          {f.recommendation}
                        </p>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={onCsv}>
            Download CSV
          </Button>
          <Button type="button" variant="secondary" onClick={onXlsx}>
            Download XLSX
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
