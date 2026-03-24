import type { ChannelId } from "@/lib/channelRules";

export type { TrafficDimensions } from "@/lib/channelRules";

export type RuleField = "source" | "medium" | "campaign";

export type RuleOperator =
  | "contains"
  | "notContains"
  | "equals"
  | "regex"
  | "startsWith"
  | "unverifiable";

/**
 * Predicate in a stable, UI/engine-friendly shape.
 * Produced from `Ga4Condition` via normalization — evaluation still uses `evaluateCondition` in channelRules.
 */
export interface NormalizedCondition {
  field: RuleField;
  operator: RuleOperator;
  value?: string;
  pattern?: string;
  caseInsensitive?: boolean;
  note?: string;
}

/** OR group: any branch can satisfy the group */
export interface NormalizedOrGroup {
  anyOf: NormalizedCondition[];
}

/**
 * Full channel definition in normalized form (mirrors `ChannelGa4Rule` groups + inter-group logic).
 */
export interface NormalizedChannelRule {
  channel: ChannelId;
  interGroupLogic: "or" | "and";
  groups: NormalizedOrGroup[];
}

export type NormalizedChannelRulesCatalog = Record<ChannelId, NormalizedChannelRule>;

/** Optional: pairing normalized condition with match result for tooling */
export interface ConditionMatchDetail {
  condition: NormalizedCondition;
  matched: boolean;
}

export interface GroupEvaluationResult {
  groupIndex: number;
  matched: boolean;
  matchedConditions: NormalizedCondition[];
  missingConditions: NormalizedCondition[];
  branchSummaries: string[];
}

/** Output of `evaluateChannelMatch` */
export interface ChannelMatchEvaluation {
  channel: ChannelId;
  matched: boolean;
  interGroupLogic: "or" | "and";
  groupResults: GroupEvaluationResult[];
  overallExplanation: string;
}

/** Output of `buildChannelGuidance` */
export interface ChannelGuidanceResult {
  channel: ChannelId;
  ruleSummaryLines: string[];
  recommendedPatternLines: string[];
  fieldPriorities: { field: "utm_source" | "utm_medium" | "utm_campaign"; detail: string }[];
  logicExplanation: string;
  exampleValues: string[];
  fragilityWarnings: string[];
  unverifiableNotes: string[];
}

export type CompatibilityStatus =
  | "compatible"
  | "partially_compatible"
  | "incompatible"
  | "missing_values";

export type CompatibilityCompleteness = "full" | "partial" | "low";

/** Output of `checkChannelCompatibility` */
export interface ChannelCompatibilityResult {
  selectedChannel: ChannelId;
  compatible: boolean;
  completeness: CompatibilityCompleteness;
  compatibilityStatus: CompatibilityStatus;
  matchedConditions: NormalizedCondition[];
  missingConditions: NormalizedCondition[];
  warnings: string[];
  recommendations: string[];
  matchedRules: string[];
  missingRules: string[];
  guidanceSummary: string;
  evaluation: ChannelMatchEvaluation;
}
