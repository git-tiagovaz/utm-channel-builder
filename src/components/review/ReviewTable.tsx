"use client";

import { Copy, Trash2, CopyPlus } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChannelSelect } from "@/components/forms/ChannelSelect";
import { useAppStore } from "@/store/appStore";
import type { ChannelId } from "@/lib/channelRules";
import { cn } from "@/lib/utils";
import { RuleEvaluationContent } from "@/components/guidance/RuleEvaluationDetails";
import {
  NO_CHANNEL_BADGE_LABEL,
  compatibilityBadgeClassName,
  compatibilityBadgeShortLabel,
} from "@/lib/compatibilityUi";

export function ReviewTable() {
  const rows = useAppStore((s) => s.reviewRows);
  const reviewFocusRowId = useAppStore((s) => s.reviewFocusRowId);
  const setReviewFocusRowId = useAppStore((s) => s.setReviewFocusRowId);
  const updateReviewUtm = useAppStore((s) => s.updateReviewUtm);
  const updateReviewChannel = useAppStore((s) => s.updateReviewChannel);
  const updateReviewNotes = useAppStore((s) => s.updateReviewNotes);
  const duplicateReviewRow = useAppStore((s) => s.duplicateReviewRow);
  const deleteReviewRow = useAppStore((s) => s.deleteReviewRow);

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URL copied");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center text-sm text-muted-foreground">
        No rows yet. Go back and generate UTMs from your inputs.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
      <Table className="min-w-[1200px] border-0">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">#</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead className="min-w-[200px]">Original URL</TableHead>
            <TableHead>utm_source</TableHead>
            <TableHead>utm_medium</TableHead>
            <TableHead>utm_campaign</TableHead>
            <TableHead>utm_content</TableHead>
            <TableHead>utm_term</TableHead>
            <TableHead className="min-w-[240px]">Final URL</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="min-w-[140px]">GA4 mapping</TableHead>
            <TableHead className="min-w-[220px]">Notes / validation</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow
              key={r.id}
              data-state={reviewFocusRowId === r.id ? "selected" : undefined}
              className={cn(
                "cursor-pointer",
                reviewFocusRowId === r.id && "bg-muted/40",
              )}
              onClick={(e) => {
                const el = e.target as HTMLElement;
                if (el.closest("input, textarea, button, [role='combobox']")) return;
                setReviewFocusRowId(r.id);
              }}
            >
              <TableCell className="align-top text-muted-foreground">{r.rowNumber}</TableCell>
              <TableCell className="align-top" onClick={(e) => e.stopPropagation()}>
                <ChannelSelect
                  allowClear={false}
                  className="h-9 w-[200px]"
                  value={r.selectedChannel}
                  onChange={(c) => updateReviewChannel(r.id, c as ChannelId | null)}
                />
              </TableCell>
              <TableCell className="align-top">
                <p className="max-w-[220px] break-all font-mono text-xs leading-relaxed">{r.originalUrl}</p>
              </TableCell>
              <TableCell className="align-top">
                <Input
                  className="h-9 min-w-[120px] font-mono text-xs"
                  value={r.utm.utm_source}
                  onChange={(e) => updateReviewUtm(r.id, { utm_source: e.target.value })}
                />
              </TableCell>
              <TableCell className="align-top">
                <Input
                  className="h-9 min-w-[120px] font-mono text-xs"
                  value={r.utm.utm_medium}
                  onChange={(e) => updateReviewUtm(r.id, { utm_medium: e.target.value })}
                />
              </TableCell>
              <TableCell className="align-top">
                <Input
                  className="h-9 min-w-[120px] font-mono text-xs"
                  value={r.utm.utm_campaign}
                  onChange={(e) => updateReviewUtm(r.id, { utm_campaign: e.target.value })}
                />
              </TableCell>
              <TableCell className="align-top">
                <Input
                  className="h-9 min-w-[100px] font-mono text-xs"
                  value={r.utm.utm_content ?? ""}
                  onChange={(e) =>
                    updateReviewUtm(r.id, { utm_content: e.target.value || undefined })
                  }
                />
              </TableCell>
              <TableCell className="align-top">
                <Input
                  className="h-9 min-w-[100px] font-mono text-xs"
                  value={r.utm.utm_term ?? ""}
                  onChange={(e) => updateReviewUtm(r.id, { utm_term: e.target.value || undefined })}
                />
              </TableCell>
              <TableCell className="align-top">
                <p className="max-w-[260px] break-all font-mono text-[11px] leading-relaxed text-primary">
                  {r.finalUrl}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-1 h-8 px-2 text-xs"
                  onClick={() => void copyUrl(r.finalUrl)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </TableCell>
              <TableCell className="align-top">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold",
                    r.validation.level === "ok" && "bg-emerald-100 text-emerald-900",
                    r.validation.level === "warning" && "bg-amber-100 text-amber-900",
                    r.validation.level === "error" && "bg-red-100 text-red-900",
                  )}
                >
                  {r.validation.level === "ok" ? "OK" : r.validation.level === "warning" ? "Warning" : "Error"}
                </span>
              </TableCell>
              <TableCell className="align-top">
                <div className="flex max-w-[200px] flex-col gap-1.5">
                  <span
                    className={cn(
                      "inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-medium capitalize",
                      r.selectedChannel
                        ? compatibilityBadgeClassName(r.compatibilityStatus)
                        : "bg-slate-100 text-slate-800",
                    )}
                  >
                    {r.selectedChannel
                      ? compatibilityBadgeShortLabel(r.compatibilityStatus)
                      : NO_CHANNEL_BADGE_LABEL}
                  </span>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {r.compatibilityExplanation.slice(0, 140)}
                    {r.compatibilityExplanation.length > 140 ? "…" : ""}
                  </p>
                  {r.channelMatchEvaluation && (
                    <details className="text-[11px]">
                      <summary className="cursor-pointer font-medium text-primary">Why?</summary>
                      <div className="mt-1 rounded border border-border bg-muted/30 p-2">
                        <RuleEvaluationContent evaluation={r.channelMatchEvaluation} />
                      </div>
                    </details>
                  )}
                </div>
              </TableCell>
              <TableCell className="align-top">
                <textarea
                  className="min-h-[72px] w-full resize-y rounded-md border border-input bg-white px-2 py-1.5 text-xs"
                  value={r.notes}
                  onChange={(e) => updateReviewNotes(r.id, e.target.value)}
                  placeholder="Stakeholder notes…"
                />
                {r.validation.findings.length > 0 && (
                  <ul
                    className={cn(
                      "mt-2 space-y-2 border-t border-border pt-2 text-[11px] leading-snug",
                      r.validation.level === "error" && "text-red-900",
                      r.validation.level === "warning" && "text-amber-900",
                      r.validation.level === "ok" && "text-muted-foreground",
                    )}
                  >
                    {r.validation.findings.map((f, i) => (
                      <li key={`${r.id}-finding-${i}`} className="list-none">
                        <p className="font-medium">{f.issue}</p>
                        <p className="mt-0.5 text-muted-foreground">
                          <span className="font-semibold text-foreground/80">Fix: </span>
                          {f.recommendation}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </TableCell>
              <TableCell className="align-top">
                <div className="flex flex-col gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    title="Duplicate row"
                    onClick={() => duplicateReviewRow(r.id)}
                  >
                    <CopyPlus className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    title="Delete row"
                    onClick={() => deleteReviewRow(r.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
