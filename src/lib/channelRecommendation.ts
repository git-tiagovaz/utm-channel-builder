/**
 * Channel Recommendation Mode — foundation only.
 *
 * Future UX (intentional extension points):
 * - Add a wizard mode toggle: "Build from selected channel" (current) vs "Recommend channel from UTMs".
 * - Call `compareAllChannelsForRecommendation(dimensions)` with partial UTMs or parsed URL query params.
 * - Present `ranked.slice(0, 3)` with `confidence`, `matched`, and `evaluation.overallExplanation`.
 * - Optional: combine with URL parser output → same `TrafficDimensions` shape as `trafficFromUtm`.
 * - First-match / GA4 priority: use `CHANNEL_IDS` order as tie-breaker (see sort in this file).
 *
 * This module ranks channels by how well proposed dimensions satisfy each definition,
 * using the same `evaluateChannelMatch` output as guidance and compatibility.
 */

import type { ChannelId } from "@/lib/channelRules";
import type { TrafficDimensions } from "@/lib/channelRules";
import { CHANNEL_IDS } from "@/lib/channelRules";
import { evaluateChannelMatch, type ChannelMatchEvaluation } from "@/lib/ruleEngine";

export interface RecommendationCandidate {
  channel: ChannelId;
  /** 0–1 heuristic: 1 = full rule match; partial credit for satisfied groups/branches */
  confidence: number;
  matched: boolean;
  explanation: string;
  evaluation: ChannelMatchEvaluation;
}

export interface ChannelRecommendationResult {
  dimensions: TrafficDimensions;
  ranked: RecommendationCandidate[];
  top: RecommendationCandidate | null;
}

function scoreEvaluation(ev: ChannelMatchEvaluation): number {
  if (ev.matched) return 1;

  const n = ev.groupResults.length;
  if (n === 0) return 0;

  if (ev.interGroupLogic === "and") {
    const matchedGroups = ev.groupResults.filter((g) => g.matched).length;
    return matchedGroups / n;
  }

  // OR between groups: best single group’s “coverage”
  let best = 0;
  for (const g of ev.groupResults) {
    const total = g.matchedConditions.length + g.missingConditions.length;
    const part = total > 0 ? g.matchedConditions.length / total : 0;
    if (g.matched) best = Math.max(best, 1);
    else best = Math.max(best, part * 0.85);
  }
  return best;
}

/**
 * Evaluate every channel in catalog order; rank by confidence then catalog index.
 * Use for future “Recommend channel” mode and for `recommendationCandidates` on rows.
 */
export function compareAllChannelsForRecommendation(
  d: TrafficDimensions,
): ChannelRecommendationResult {
  const withScores: RecommendationCandidate[] = CHANNEL_IDS.map((channel) => {
    const evaluation = evaluateChannelMatch(channel, d);
    const confidence = scoreEvaluation(evaluation);
    return {
      channel,
      confidence,
      matched: evaluation.matched,
      explanation: evaluation.overallExplanation,
      evaluation,
    };
  });

  withScores.sort((a, b) => {
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return CHANNEL_IDS.indexOf(a.channel) - CHANNEL_IDS.indexOf(b.channel);
  });

  const top = withScores[0] ?? null;

  return {
    dimensions: d,
    ranked: withScores,
    top,
  };
}
