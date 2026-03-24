"use client";

import { create } from "zustand";
import type { ChannelId } from "@/lib/channelRules";
import type {
  ChannelAssignmentMode,
  ColumnMapping,
  InputMode,
  ParsedRow,
  ReviewRow,
  StepId,
} from "@/types";
import { generateDefaultUtms } from "@/lib/utmGenerator";
import { buildTaggedUrl } from "@/lib/urlUtils";
import { validateReviewRow } from "@/lib/validation";
import { CHANNEL_IDS } from "@/lib/channelRules";
import { guessColumnMapping, mapRecordsToParsedRows } from "@/lib/fileParsers";
import { computeReviewRowDerived } from "@/lib/reviewRowCompute";

export type { StepId };

export function normalizeChannelHint(hint: string | undefined): ChannelId | null {
  if (!hint) return null;
  const t = hint.trim();
  const found = CHANNEL_IDS.find((c) => c.toLowerCase() === t.toLowerCase());
  return found ?? null;
}

function resolveChannelForRow(
  p: ParsedRow,
  assignmentMode: ChannelAssignmentMode,
  bulkChannel: ChannelId | null,
  rowChannels: Record<string, ChannelId | null>,
): ChannelId | null {
  if (assignmentMode === "bulk") return bulkChannel;
  return rowChannels[p.id] ?? normalizeChannelHint(p.meta.channelHint);
}

function buildReviewRows(args: {
  parsed: ParsedRow[];
  rowChannels: Record<string, ChannelId | null>;
  bulkChannel: ChannelId | null;
  assignmentMode: ChannelAssignmentMode;
  overwriteUtms: boolean;
  bulkSocialPlatform?: string;
  campaignPreset?: string;
}): ReviewRow[] {
  return args.parsed.map((p, idx) => {
    const selected = resolveChannelForRow(
      p,
      args.assignmentMode,
      args.bulkChannel,
      args.rowChannels,
    );

    const emptyUtm = {
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
      utm_content: undefined as string | undefined,
      utm_term: undefined as string | undefined,
    };

    if (!selected) {
      const validation = validateReviewRow({
        originalUrl: p.originalUrl,
        channel: null,
        utm: emptyUtm,
        overwriteUtms: args.overwriteUtms,
      });
      const derived = computeReviewRowDerived({ selectedChannel: null, utm: emptyUtm });
      return {
        id: p.id,
        rowNumber: idx + 1,
        originalUrl: p.originalUrl,
        selectedChannel: null,
        utm: emptyUtm,
        finalUrl: p.originalUrl,
        validation,
        notes: p.meta.notes ?? "",
        extraColumns: p.extraColumns,
        ...derived,
      };
    }

    const utm = generateDefaultUtms({
      channel: selected,
      meta: p.meta,
      socialPlatform: args.bulkSocialPlatform,
      campaignPreset: args.campaignPreset,
    });

    const validation = validateReviewRow({
      originalUrl: p.originalUrl,
      channel: selected,
      utm,
      overwriteUtms: args.overwriteUtms,
    });

    const finalUrl =
      validation.level !== "error"
        ? buildTaggedUrl(p.originalUrl, utm, { overwriteExistingUtms: args.overwriteUtms })
        : p.originalUrl;

    const derived = computeReviewRowDerived({ selectedChannel: selected, utm });

    return {
      id: p.id,
      rowNumber: idx + 1,
      originalUrl: p.originalUrl,
      selectedChannel: selected,
      utm,
      finalUrl,
      validation,
      notes: p.meta.notes ?? "",
      extraColumns: p.extraColumns,
      ...derived,
    };
  });
}

interface AppState {
  step: StepId;
  inputMode: InputMode;
  overwriteUtms: boolean;
  campaignPreset: string;
  /** Single-URL flow: ready-to-use rows */
  parsedRows: ParsedRow[];
  /** File flow: raw sheet rows before column mapping */
  rawRecords: Record<string, unknown>[];
  uploadHeaders: string[];
  columnMapping: ColumnMapping;
  assignmentMode: ChannelAssignmentMode;
  bulkChannel: ChannelId | null;
  rowChannels: Record<string, ChannelId | null>;
  bulkSocialPlatform: string;
  reviewRows: ReviewRow[];
  /** Step 3: which row drives the Channel Guidance side panel */
  reviewFocusRowId: string | null;
  setReviewFocusRowId: (id: string | null) => void;
  setStep: (s: StepId) => void;
  setInputMode: (m: InputMode) => void;
  setOverwriteUtms: (v: boolean) => void;
  setCampaignPreset: (v: string) => void;
  setSingleParsedRows: (rows: ParsedRow[]) => void;
  setFileUpload: (headers: string[], records: Record<string, unknown>[]) => void;
  setColumnMapping: (m: ColumnMapping) => void;
  setAssignmentMode: (m: ChannelAssignmentMode) => void;
  setBulkChannel: (c: ChannelId | null) => void;
  setRowChannel: (rowId: string, c: ChannelId | null) => void;
  setBulkSocialPlatform: (s: string) => void;
  generateReview: () => boolean;
  updateReviewUtm: (id: string, patch: Partial<ReviewRow["utm"]>) => void;
  updateReviewChannel: (id: string, c: ChannelId | null) => void;
  updateReviewNotes: (id: string, notes: string) => void;
  duplicateReviewRow: (id: string) => void;
  deleteReviewRow: (id: string) => void;
  revalidateRow: (id: string) => void;
  reset: () => void;
}

const initialMapping: ColumnMapping = {};

export const useAppStore = create<AppState>((set, get) => ({
  step: 1,
  inputMode: "single",
  overwriteUtms: false,
  campaignPreset: "",
  parsedRows: [],
  rawRecords: [],
  uploadHeaders: [],
  columnMapping: initialMapping,
  assignmentMode: "bulk",
  bulkChannel: null,
  rowChannels: {},
  bulkSocialPlatform: "",
  reviewRows: [],
  reviewFocusRowId: null,

  setStep: (s) => set({ step: s }),
  setReviewFocusRowId: (id) => set({ reviewFocusRowId: id }),
  setInputMode: (m) => set({ inputMode: m }),
  setOverwriteUtms: (v) => set({ overwriteUtms: v }),
  setCampaignPreset: (v) => set({ campaignPreset: v }),
  setSingleParsedRows: (rows) =>
    set({
      parsedRows: rows,
      rawRecords: [],
      uploadHeaders: [],
      columnMapping: {},
      inputMode: "single",
      rowChannels: {},
    }),
  setFileUpload: (headers, records) =>
    set({
      rawRecords: records,
      uploadHeaders: headers,
      columnMapping: guessColumnMapping(headers),
      parsedRows: [],
      inputMode: "file",
      rowChannels: {},
    }),
  setColumnMapping: (m) => set({ columnMapping: m }),
  setAssignmentMode: (m) => set({ assignmentMode: m }),
  setBulkChannel: (c) => set({ bulkChannel: c }),
  setRowChannel: (rowId, c) =>
    set((state) => ({
      rowChannels: { ...state.rowChannels, [rowId]: c },
    })),
  setBulkSocialPlatform: (s) => set({ bulkSocialPlatform: s }),

  generateReview: () => {
    const state = get();
    let parsed: ParsedRow[] = state.parsedRows;
    if (state.inputMode === "file") {
      if (!state.columnMapping.url || state.rawRecords.length === 0) {
        return false;
      }
      parsed = mapRecordsToParsedRows(
        state.rawRecords,
        state.columnMapping,
        state.uploadHeaders,
      ).rows;
    }
    if (parsed.length === 0) return false;

    if (state.assignmentMode === "bulk") {
      if (!state.bulkChannel) return false;
    } else {
      const incomplete = parsed.some(
        (p) =>
          !resolveChannelForRow(p, state.assignmentMode, state.bulkChannel, state.rowChannels),
      );
      if (incomplete) return false;
    }

    const reviewRows = buildReviewRows({
      parsed,
      rowChannels: state.rowChannels,
      bulkChannel: state.bulkChannel,
      assignmentMode: state.assignmentMode,
      overwriteUtms: state.overwriteUtms,
      bulkSocialPlatform: state.bulkSocialPlatform,
      campaignPreset: state.campaignPreset,
    });
    set({
      reviewRows,
      step: 3,
      reviewFocusRowId: reviewRows[0]?.id ?? null,
    });
    return true;
  },

  updateReviewUtm: (id, patch) => {
    set((state) => {
      const next = state.reviewRows.map((r) => {
        if (r.id !== id) return r;
        const utm = { ...r.utm, ...patch };
        const validation = validateReviewRow({
          originalUrl: r.originalUrl,
          channel: r.selectedChannel,
          utm,
          overwriteUtms: state.overwriteUtms,
        });
        const finalUrl =
          r.selectedChannel && validation.level !== "error"
            ? buildTaggedUrl(r.originalUrl, utm, { overwriteExistingUtms: state.overwriteUtms })
            : r.originalUrl;
        const derived = computeReviewRowDerived({ selectedChannel: r.selectedChannel, utm });
        return { ...r, utm, validation, finalUrl, ...derived };
      });
      return { reviewRows: next };
    });
  },

  updateReviewChannel: (id, c) => {
    set((state) => {
      const next = state.reviewRows.map((r) => {
        if (r.id !== id) return r;
        if (!c) {
          const emptyUtm = {
            utm_source: "",
            utm_medium: "",
            utm_campaign: "",
            utm_content: undefined as string | undefined,
            utm_term: undefined as string | undefined,
          };
          const validation = validateReviewRow({
            originalUrl: r.originalUrl,
            channel: null,
            utm: emptyUtm,
            overwriteUtms: state.overwriteUtms,
          });
          const derived = computeReviewRowDerived({ selectedChannel: null, utm: emptyUtm });
          return {
            ...r,
            selectedChannel: null,
            utm: emptyUtm,
            validation,
            finalUrl: r.originalUrl,
            ...derived,
          };
        }
        const utm = generateDefaultUtms({
          channel: c,
          meta: {
            campaign_name: r.utm.utm_campaign,
            source: r.utm.utm_source,
            medium: r.utm.utm_medium,
            content: r.utm.utm_content,
            term: r.utm.utm_term,
            notes: r.notes,
          },
          socialPlatform: state.bulkSocialPlatform,
          campaignPreset: state.campaignPreset,
        });
        const validation = validateReviewRow({
          originalUrl: r.originalUrl,
          channel: c,
          utm,
          overwriteUtms: state.overwriteUtms,
        });
        const finalUrl =
          validation.level !== "error"
            ? buildTaggedUrl(r.originalUrl, utm, { overwriteExistingUtms: state.overwriteUtms })
            : r.originalUrl;
        const derived = computeReviewRowDerived({ selectedChannel: c, utm });
        return { ...r, selectedChannel: c, utm, validation, finalUrl, ...derived };
      });
      return { reviewRows: next };
    });
  },

  updateReviewNotes: (id, notes) =>
    set((state) => ({
      reviewRows: state.reviewRows.map((r) => (r.id === id ? { ...r, notes } : r)),
    })),

  duplicateReviewRow: (id) =>
    set((state) => {
      const idx = state.reviewRows.findIndex((r) => r.id === id);
      if (idx < 0) return state;
      const source = state.reviewRows[idx];
      const newId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `row_${Math.random().toString(36).slice(2)}`;
      const clone: ReviewRow = {
        ...source,
        id: newId,
        rowNumber: source.rowNumber + 1,
      };
      const rest = state.reviewRows.slice(idx + 1).map((r, i) => ({
        ...r,
        rowNumber: clone.rowNumber + i + 1,
      }));
      const head = state.reviewRows.slice(0, idx + 1);
      const merged = [...head, clone, ...rest].map((r, i) => ({ ...r, rowNumber: i + 1 }));
      return { reviewRows: merged };
    }),

  deleteReviewRow: (id) =>
    set((state) => {
      const filtered = state.reviewRows
        .filter((r) => r.id !== id)
        .map((r, i) => ({ ...r, rowNumber: i + 1 }));
      const nextFocus =
        state.reviewFocusRowId === id ? (filtered[0]?.id ?? null) : state.reviewFocusRowId;
      return { reviewRows: filtered, reviewFocusRowId: nextFocus };
    }),

  revalidateRow: (id) => {
    const state = get();
    const r = state.reviewRows.find((x) => x.id === id);
    if (!r) return;
    get().updateReviewUtm(id, {});
  },

  reset: () =>
    set({
      step: 1,
      inputMode: "single",
      overwriteUtms: false,
      campaignPreset: "",
      parsedRows: [],
      rawRecords: [],
      uploadHeaders: [],
      columnMapping: {},
      assignmentMode: "bulk",
      bulkChannel: null,
      rowChannels: {},
      bulkSocialPlatform: "",
      reviewRows: [],
      reviewFocusRowId: null,
    }),
}));
