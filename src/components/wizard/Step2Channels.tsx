"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppStore } from "@/store/appStore";
import { normalizeChannelHint } from "@/store/appStore";
import { mapRecordsToParsedRows } from "@/lib/fileParsers";
import { ChannelSelect } from "@/components/forms/ChannelSelect";
import { ChannelGuidanceCard } from "@/components/guidance/ChannelGuidanceCard";
import { RuleEvaluationContent } from "@/components/guidance/RuleEvaluationDetails";
import type { ImportColumnKey } from "@/types";
import type { ChannelId } from "@/lib/channelRules";
import { checkChannelCompatibility } from "@/lib/channelCompatibility";
import { trafficFromRowMeta } from "@/lib/validation";
import {
  NO_CHANNEL_BADGE_LABEL,
  compatibilityBadgeClassName,
  compatibilityBadgeShortLabel,
} from "@/lib/compatibilityUi";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const COLUMN_LABELS: Record<ImportColumnKey, string> = {
  url: "URL (required)",
  campaign_name: "Campaign name",
  source: "Source / utm_source hint",
  medium: "Medium / utm_medium hint",
  content: "Content",
  term: "Term",
  channel: "Channel (optional)",
  notes: "Notes",
};

const COLUMN_KEYS: ImportColumnKey[] = [
  "url",
  "campaign_name",
  "source",
  "medium",
  "content",
  "term",
  "channel",
  "notes",
];

function rowChannel(
  assignmentMode: "bulk" | "per_row",
  bulkChannel: ChannelId | null,
  rowChannels: Record<string, ChannelId | null>,
  rowId: string,
  channelHint?: string,
): ChannelId | null {
  if (assignmentMode === "bulk") return bulkChannel;
  return rowChannels[rowId] ?? normalizeChannelHint(channelHint);
}

export function Step2Channels() {
  const inputMode = useAppStore((s) => s.inputMode);
  const uploadHeaders = useAppStore((s) => s.uploadHeaders);
  const columnMapping = useAppStore((s) => s.columnMapping);
  const setColumnMapping = useAppStore((s) => s.setColumnMapping);
  const rawRecords = useAppStore((s) => s.rawRecords);
  const parsedRows = useAppStore((s) => s.parsedRows);
  const assignmentMode = useAppStore((s) => s.assignmentMode);
  const setAssignmentMode = useAppStore((s) => s.setAssignmentMode);
  const bulkChannel = useAppStore((s) => s.bulkChannel);
  const setBulkChannel = useAppStore((s) => s.setBulkChannel);
  const rowChannels = useAppStore((s) => s.rowChannels);
  const setRowChannel = useAppStore((s) => s.setRowChannel);
  const bulkSocialPlatform = useAppStore((s) => s.bulkSocialPlatform);
  const setBulkSocialPlatform = useAppStore((s) => s.setBulkSocialPlatform);

  const [focusRowId, setFocusRowId] = useState<string | null>(null);

  const mappedFileRows = useMemo(() => {
    if (inputMode !== "file" || !columnMapping.url || rawRecords.length === 0) return [];
    return mapRecordsToParsedRows(rawRecords, columnMapping, uploadHeaders).rows;
  }, [inputMode, columnMapping, rawRecords, uploadHeaders]);

  const previewRows = useMemo(() => {
    if (inputMode === "file") return mappedFileRows.slice(0, 8);
    return parsedRows.slice(0, 8);
  }, [inputMode, mappedFileRows, parsedRows]);

  const perRowSource = useMemo(() => {
    if (inputMode === "file") return mappedFileRows;
    return parsedRows;
  }, [inputMode, mappedFileRows, parsedRows]);

  useEffect(() => {
    if (perRowSource.length === 0) {
      setFocusRowId(null);
      return;
    }
    setFocusRowId((cur) => {
      if (cur && perRowSource.some((r) => r.id === cur)) return cur;
      return perRowSource[0]!.id;
    });
  }, [perRowSource]);

  const focusedRow = useMemo(
    () => perRowSource.find((r) => r.id === focusRowId) ?? perRowSource[0] ?? null,
    [perRowSource, focusRowId],
  );

  /** Bulk: first row hints; per-row: focused row hints */
  const guidanceTraffic = useMemo(() => {
    if (perRowSource.length === 0) return undefined;
    if (assignmentMode === "bulk") {
      return trafficFromRowMeta(perRowSource[0].meta);
    }
    return focusedRow ? trafficFromRowMeta(focusedRow.meta) : undefined;
  }, [assignmentMode, perRowSource, focusedRow]);

  const guidanceChannel = useMemo(() => {
    if (assignmentMode === "bulk") return bulkChannel;
    if (!focusedRow) return null;
    return rowChannel(assignmentMode, bulkChannel, rowChannels, focusedRow.id, focusedRow.meta.channelHint);
  }, [assignmentMode, bulkChannel, rowChannels, focusedRow]);

  const guidanceCompatibility = useMemo(() => {
    if (!guidanceChannel) return undefined;
    const dims = guidanceTraffic ?? { source: "", medium: "", campaign: "" };
    return checkChannelCompatibility(guidanceChannel, dims);
  }, [guidanceChannel, guidanceTraffic]);

  const showSocialHint =
    bulkChannel === "Paid Social" ||
    bulkChannel === "Organic Social" ||
    bulkChannel === "AI Platforms";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(280px,340px)] lg:items-start">
      <div className="space-y-6">
        {inputMode === "file" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Column mapping</CardTitle>
              <CardDescription>
                Match spreadsheet columns to UTM fields. URL column is required.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {COLUMN_KEYS.map((key) => (
                <div key={key} className="space-y-1.5">
                  <Label>{COLUMN_LABELS[key]}</Label>
                  <Select
                    value={columnMapping[key] ?? "__skip__"}
                    onValueChange={(v) =>
                      setColumnMapping({
                        ...columnMapping,
                        [key]: v === "__skip__" ? undefined : v,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="— Not mapped —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__skip__">— Not mapped —</SelectItem>
                      {uploadHeaders.map((h) => (
                        <SelectItem key={`${key}-${h}`} value={h}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Channel assignment</CardTitle>
            <CardDescription>
              A channel is required for every row. Use bulk mode for one channel across the import, or assign per row.
              Mapped spreadsheet channel values pre-fill when they match the catalog.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-4">
              <div className="space-y-2">
                <Label>Assignment mode</Label>
                <Select
                  value={assignmentMode}
                  onValueChange={(v) => setAssignmentMode(v as "bulk" | "per_row")}
                >
                  <SelectTrigger className="w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bulk">Bulk (one channel for all)</SelectItem>
                    <SelectItem value="per_row">Per row</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {assignmentMode === "bulk" && (
                <div className="min-w-[240px] flex-1 space-y-2">
                  <Label>Channel</Label>
                  <ChannelSelect
                    allowClear={false}
                    value={bulkChannel}
                    onChange={(c) => setBulkChannel(c as ChannelId | null)}
                  />
                </div>
              )}
              {assignmentMode === "bulk" && showSocialHint && (
                <div className="min-w-[220px] flex-1 space-y-2">
                  <Label>Platform / source override</Label>
                  <Input
                    placeholder="e.g. instagram, chatgpt"
                    value={bulkSocialPlatform}
                    onChange={(e) => setBulkSocialPlatform(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Used for Paid Social, Organic Social, and AI Platforms defaults when not inferred from text.
                  </p>
                </div>
              )}
            </div>

            {assignmentMode === "per_row" && (
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>GA4 mapping</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {perRowSource.map((r, i) => {
                      const ch = rowChannel(
                        assignmentMode,
                        bulkChannel,
                        rowChannels,
                        r.id,
                        r.meta.channelHint,
                      );
                      const traffic = trafficFromRowMeta(r.meta);
                      const compat = ch ? checkChannelCompatibility(ch, traffic) : null;

                      const badgeLabel = !ch
                        ? NO_CHANNEL_BADGE_LABEL
                        : compat
                          ? compatibilityBadgeShortLabel(compat.compatibilityStatus)
                          : NO_CHANNEL_BADGE_LABEL;

                      const badgeClass = !ch
                        ? "bg-slate-100 text-slate-800"
                        : compat
                          ? compatibilityBadgeClassName(compat.compatibilityStatus)
                          : "bg-slate-100 text-slate-800";

                      return (
                        <TableRow
                          key={r.id}
                          data-state={focusRowId === r.id ? "selected" : undefined}
                          className={cn(focusRowId === r.id && "bg-muted/40")}
                          onClick={() => setFocusRowId(r.id)}
                        >
                          <TableCell>{i + 1}</TableCell>
                          <TableCell className="max-w-[280px] truncate font-mono text-xs">
                            {r.originalUrl}
                          </TableCell>
                          <TableCell
                            className="min-w-[220px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ChannelSelect
                              allowClear={false}
                              value={ch}
                              onChange={(c) => setRowChannel(r.id, c)}
                              placeholder="Select channel"
                            />
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "inline-flex w-fit rounded-full px-2 py-0.5 font-medium capitalize whitespace-nowrap",
                                  badgeClass,
                                )}
                              >
                                {badgeLabel}
                              </span>
                              {compat && (
                                <Dialog>
                                  <DialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 px-2 text-[11px] text-primary hover:text-primary"
                                    >
                                      Why?
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                                    <DialogHeader>
                                      <DialogTitle>GA4 Rule Evaluation</DialogTitle>
                                      <DialogDescription className="font-mono text-[11px] truncate">
                                        {r.originalUrl}
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="mt-2">
                                      <RuleEvaluationContent evaluation={compat.evaluation} />
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Preview</CardTitle>
            <CardDescription>First rows after mapping (file) or your captured URLs (single).</CardDescription>
          </CardHeader>
          <CardContent>
            {previewRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Source hint</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((r, i) => (
                    <TableRow key={r.id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell className="max-w-xs truncate font-mono text-xs">{r.originalUrl}</TableCell>
                      <TableCell>{r.meta.campaign_name ?? "—"}</TableCell>
                      <TableCell>{r.meta.source ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3 lg:sticky lg:top-4">
        {assignmentMode === "per_row" && focusedRow && (
          <p className="text-xs text-muted-foreground">
            Guidance uses the row you selected in the per-row table (click a row). Compatibility compares your mapped
            source/medium/campaign hints to the selected channel&apos;s rules.
          </p>
        )}
        {assignmentMode === "bulk" && perRowSource.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Compatibility preview uses source/medium/campaign hints from the first row in your import.
          </p>
        )}
        <ChannelGuidanceCard
          channel={guidanceChannel}
          traffic={guidanceTraffic ?? { source: "", medium: "", campaign: "" }}
          compatibilityResult={guidanceChannel ? guidanceCompatibility : undefined}
        />
      </div>
    </div>
  );
}
