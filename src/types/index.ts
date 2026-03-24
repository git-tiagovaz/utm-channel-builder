import type { ChannelId } from "@/lib/channelRules";
import type { ChannelMatchEvaluation, CompatibilityStatus } from "@/types/channelEngine";
import type { RecommendationCandidate } from "@/lib/channelRecommendation";

export type {
  ChannelMatchEvaluation,
  ChannelGuidanceResult,
  ChannelCompatibilityResult,
  NormalizedCondition,
  NormalizedChannelRule,
} from "@/types/channelEngine";

/** Canonical column keys after mapping */
export type ImportColumnKey =
  | "url"
  | "campaign_name"
  | "source"
  | "medium"
  | "content"
  | "term"
  | "channel"
  | "notes";

export type ColumnMapping = Partial<Record<ImportColumnKey, string>>;

export type InputMode = "single" | "file";

export type ChannelAssignmentMode = "bulk" | "per_row";

export interface RowMetadata {
  campaign_name?: string;
  source?: string;
  medium?: string;
  content?: string;
  term?: string;
  notes?: string;
  /** From file: original channel hint */
  channelHint?: string;
}

export interface ParsedRow {
  id: string;
  originalUrl: string;
  meta: RowMetadata;
  /** Extra columns from upload preserved for export */
  extraColumns?: Record<string, string>;
}

export interface UtmParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content?: string;
  utm_term?: string;
}

export type ValidationLevel = "ok" | "warning" | "error";

export interface ValidationFinding {
  issue: string;
  recommendation: string;
}

export interface RowValidation {
  level: ValidationLevel;
  findings: ValidationFinding[];
}

export interface ReviewRow {
  id: string;
  rowNumber: number;
  originalUrl: string;
  selectedChannel: ChannelId | null;
  utm: UtmParams;
  finalUrl: string;
  validation: RowValidation;
  notes: string;
  extraColumns?: Record<string, string>;
  /** Proposed / current values checked against GA4 rules (mirrors utm_* for review). */
  proposedUtmSource: string;
  proposedUtmMedium: string;
  proposedUtmCampaign: string;
  compatibilityStatus: CompatibilityStatus;
  compatibilityExplanation: string;
  guidanceSummary: string;
  matchedRules: string[];
  missingRules: string[];
  /** Top candidates from compareAllChannelsForRecommendation — reserved for Channel Recommendation Mode. */
  recommendationCandidates: RecommendationCandidate[];
  /** Rule engine evaluation for expandable “Why?” (same object as compatibility pipeline). */
  channelMatchEvaluation: ChannelMatchEvaluation | null;
}

export type StepId = 1 | 2 | 3 | 4;

export interface SocialPlatformOption {
  value: string;
  label: string;
}
