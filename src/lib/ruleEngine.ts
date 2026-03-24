/**
 * Rule evaluation with structured explanation output.
 * Authoritative predicates: `Ga4Condition` + `evaluateCondition` in channelRules.ts.
 */

import {
  CHANNEL_IDS,
  GA4_CHANNEL_RULES,
  evaluateCondition,
  channelRuleMatches,
  type ChannelId,
  type ChannelGa4Rule,
  type Ga4Condition,
  type Ga4OrGroup,
  type TrafficDimensions,
} from "@/lib/channelRules";
import { normalizeGa4Condition, describeNormalizedCondition } from "@/lib/ruleNormalization";
import type {
  ChannelMatchEvaluation,
  GroupEvaluationResult,
  NormalizedCondition,
} from "@/types/channelEngine";

export type {
  RuleField,
  RuleOperator,
  NormalizedCondition,
  ConditionMatchDetail,
  GroupEvaluationResult,
  ChannelMatchEvaluation,
} from "@/types/channelEngine";

export { normalizeGa4Condition, describeNormalizedCondition } from "@/lib/ruleNormalization";

function evaluateGroupDetailed(
  group: Ga4OrGroup,
  groupIndex: number,
  d: TrafficDimensions,
): GroupEvaluationResult {
  const branchSummaries: string[] = [];
  const matchedNorm: NormalizedCondition[] = [];
  const missingNorm: NormalizedCondition[] = [];

  let anyMatched = false;
  const verifiableBranches: Ga4Condition[] = [];

  for (const c of group.anyOf) {
    if (c.kind === "utm_only_unverifiable") {
      branchSummaries.push(
        `Non-UTM signal: ${c.note} — cannot be confirmed from UTM fields alone`,
      );
      continue;
    }
    verifiableBranches.push(c);
    const ok = evaluateCondition(c, d);
    const norm = normalizeGa4Condition(c);
    branchSummaries.push(
      `${describeNormalizedCondition(norm)} → ${ok ? "satisfied" : "not satisfied"}`,
    );
    if (ok) {
      anyMatched = true;
      matchedNorm.push(norm);
    }
  }

  if (!anyMatched) {
    for (const c of verifiableBranches) {
      missingNorm.push(normalizeGa4Condition(c));
    }
  }

  return {
    groupIndex,
    matched: anyMatched,
    matchedConditions: matchedNorm,
    missingConditions: anyMatched ? [] : missingNorm,
    branchSummaries,
  };
}

function buildOverallExplanation(
  rule: ChannelGa4Rule,
  groupResults: GroupEvaluationResult[],
  matched: boolean,
): string {
  if (matched) {
    if (rule.type === "and") {
      return `All ${groupResults.length} required rule groups are satisfied for this channel.`;
    }
    if (groupResults.length === 1) {
      return "At least one rule branch in the group matches your current UTM values.";
    }
    return `At least one of the ${groupResults.length} groups matches (OR logic between groups).`;
  }

  if (rule.type === "and") {
    const failed = groupResults.filter((g) => !g.matched);
    const parts = failed.map((g) => {
      const missing = g.missingConditions.map((m) => describeNormalizedCondition(m)).join("; ");
      return `Group ${g.groupIndex + 1} is not satisfied${missing ? ` — need one of: ${missing}` : ""}`;
    });
    return `This channel uses AND logic across ${groupResults.length} groups. ${parts.join(" ")}`;
  }

  const allMissing = groupResults
    .flatMap((g) => g.missingConditions)
    .map((m) => describeNormalizedCondition(m));
  if (allMissing.length > 0) {
    return `No rule group matched. Typical branches include: ${allMissing.slice(0, 6).join("; ")}${allMissing.length > 6 ? "…" : ""}`;
  }
  return "No verifiable UTM rule branch matched your current values.";
}

/**
 * Full channel evaluation with per-group breakdown and plain-language explanation.
 */
export function evaluateChannelMatch(
  channel: ChannelId,
  d: TrafficDimensions,
): ChannelMatchEvaluation {
  if (channel === "Direct") {
    return {
      channel: "Direct",
      matched: true,
      interGroupLogic: "or",
      groupResults: [],
      overallExplanation:
        "Direct is the fallback channel in this model — there is no positive UTM rule to satisfy.",
    };
  }

  const rule = GA4_CHANNEL_RULES[channel];
  const groupResults = rule.groups.map((g, i) => evaluateGroupDetailed(g, i, d));
  const matched =
    rule.type === "or"
      ? groupResults.some((g) => g.matched)
      : groupResults.every((g) => g.matched);

  return {
    channel,
    matched,
    interGroupLogic: rule.type,
    groupResults,
    overallExplanation: buildOverallExplanation(rule, groupResults, matched),
  };
}

export function evaluateChannelRuleBoolean(channel: ChannelId, d: TrafficDimensions): boolean {
  if (channel === "Direct") return true;
  return channelRuleMatches(GA4_CHANNEL_RULES[channel], d);
}

export function compareAllChannels(d: TrafficDimensions): ChannelMatchEvaluation[] {
  return CHANNEL_IDS.map((ch) => evaluateChannelMatch(ch, d));
}
