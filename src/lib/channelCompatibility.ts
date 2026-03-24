import type { ChannelId } from "@/lib/channelRules";
import type { TrafficDimensions } from "@/lib/channelRules";
import { evaluateChannelMatch } from "@/lib/ruleEngine";
import { describeNormalizedCondition } from "@/lib/ruleNormalization";
import type {
  ChannelCompatibilityResult,
  ChannelMatchEvaluation,
  CompatibilityCompleteness,
  CompatibilityStatus,
} from "@/types/channelEngine";

export type {
  ChannelCompatibilityResult,
  CompatibilityCompleteness,
  CompatibilityStatus,
} from "@/types/channelEngine";

function dimsAreEmpty(d: TrafficDimensions): boolean {
  return !d.source.trim() && !d.medium.trim() && !d.campaign.trim();
}

function buildWarningsAndRecommendations(
  channel: ChannelId,
  ev: ChannelMatchEvaluation,
  d: TrafficDimensions,
): { warnings: string[]; recommendations: string[] } {
  const warnings: string[] = [];
  const recommendations: string[] = [];

  if (ev.matched) {
    return { warnings, recommendations };
  }

  warnings.push(
    `Selected channel is ${channel}, but your current UTM values do not satisfy this channel’s GA4 rule set. ${ev.overallExplanation}`,
  );

  if (ev.interGroupLogic === "and") {
    const okGroups = ev.groupResults.filter((g) => g.matched);
    const bad = ev.groupResults.filter((g) => !g.matched);
    if (okGroups.length > 0 && bad.length > 0) {
      warnings.push(
        `Only ${okGroups.length} of ${ev.groupResults.length} required rule groups are satisfied. ${bad.map((g) => `Group ${g.groupIndex + 1} still needs: ${g.missingConditions.map((m) => describeNormalizedCondition(m)).join(" OR ")}`).join(" ")}`,
      );
    }
  }

  for (const g of ev.groupResults) {
    for (const m of g.missingConditions) {
      recommendations.push(`Adjust so that ${describeNormalizedCondition(m)}.`);
    }
  }

  if (!d.medium.trim() && !dimsAreEmpty(d)) {
    recommendations.push("Add utm_medium — most channel rules depend on it.");
  }
  if (!d.source.trim() && !dimsAreEmpty(d)) {
    recommendations.push("Add utm_source — many channels require a specific source pattern.");
  }

  return { warnings, recommendations };
}

/**
 * Rule-aware compatibility for a manually selected channel vs proposed UTM dimensions.
 */
export function checkChannelCompatibility(
  channel: ChannelId,
  proposed: TrafficDimensions,
): ChannelCompatibilityResult {
  const evaluation = evaluateChannelMatch(channel, proposed);
  const matchedConditions = evaluation.groupResults.flatMap((g) => g.matchedConditions);
  const missingConditions = evaluation.groupResults.flatMap((g) => g.missingConditions);

  const matchedRules = matchedConditions.map((c) => describeNormalizedCondition(c));
  const missingRules = missingConditions.map((c) => describeNormalizedCondition(c));

  let compatibilityStatus: CompatibilityStatus;
  let completeness: CompatibilityCompleteness;

  if (dimsAreEmpty(proposed)) {
    compatibilityStatus = "missing_values";
    completeness = "low";
  } else if (evaluation.matched) {
    compatibilityStatus = "compatible";
    completeness = "full";
  } else {
    const anyPartial =
      evaluation.groupResults.some((g) => g.matchedConditions.length > 0) ||
      matchedConditions.length > 0;
    compatibilityStatus = anyPartial ? "partially_compatible" : "incompatible";
    completeness = anyPartial ? "partial" : "low";
  }

  const { warnings, recommendations } = buildWarningsAndRecommendations(
    channel,
    evaluation,
    proposed,
  );

  const guidanceSummary = evaluation.matched
    ? `Values align with the documented rules for ${channel}.`
    : `Values do not yet satisfy the documented rules for ${channel}.`;

  return {
    selectedChannel: channel,
    compatible: evaluation.matched,
    completeness,
    compatibilityStatus,
    matchedConditions,
    missingConditions,
    warnings,
    recommendations,
    matchedRules,
    missingRules,
    guidanceSummary,
    evaluation,
  };
}
