import type { ChannelId } from "@/lib/channelRules";
import type { UtmParams, ReviewRow } from "@/types";
import { checkChannelCompatibility, type CompatibilityStatus } from "@/lib/channelCompatibility";
import { compareAllChannelsForRecommendation, type RecommendationCandidate } from "@/lib/channelRecommendation";

export type ReviewRowDerived = Pick<
  ReviewRow,
  | "proposedUtmSource"
  | "proposedUtmMedium"
  | "proposedUtmCampaign"
  | "compatibilityStatus"
  | "compatibilityExplanation"
  | "guidanceSummary"
  | "matchedRules"
  | "missingRules"
  | "recommendationCandidates"
  | "channelMatchEvaluation"
>;

export function computeReviewRowDerived(args: {
  selectedChannel: ChannelId | null;
  utm: UtmParams;
}): ReviewRowDerived {
  const proposedUtmSource = args.utm.utm_source ?? "";
  const proposedUtmMedium = args.utm.utm_medium ?? "";
  const proposedUtmCampaign = args.utm.utm_campaign ?? "";

  if (!args.selectedChannel) {
    return {
      proposedUtmSource,
      proposedUtmMedium,
      proposedUtmCampaign,
      compatibilityStatus: "missing_values",
      compatibilityExplanation: "No channel selected — choose a channel to evaluate GA4 mapping.",
      guidanceSummary: "",
      matchedRules: [],
      missingRules: [],
      recommendationCandidates: [],
      channelMatchEvaluation: null,
    };
  }

  const dims = {
    source: proposedUtmSource,
    medium: proposedUtmMedium,
    campaign: proposedUtmCampaign,
  };

  const compat = checkChannelCompatibility(args.selectedChannel, dims);
  const rec = compareAllChannelsForRecommendation(dims);

  const top3: RecommendationCandidate[] = rec.ranked.slice(0, 3).map((r) => ({
    channel: r.channel,
    confidence: r.confidence,
    matched: r.matched,
    explanation: r.explanation,
    evaluation: r.evaluation,
  }));

  const explanation = compat.evaluation.overallExplanation;

  return {
    proposedUtmSource,
    proposedUtmMedium,
    proposedUtmCampaign,
    compatibilityStatus: compat.compatibilityStatus,
    compatibilityExplanation: explanation,
    guidanceSummary: compat.guidanceSummary,
    matchedRules: compat.matchedRules,
    missingRules: compat.missingRules,
    recommendationCandidates: top3,
    channelMatchEvaluation: compat.evaluation,
  };
}

/** @deprecated Prefer `compatibilityBadgeShortLabel` from `@/lib/compatibilityUi` for badges. */
export function compatibilityLabel(status: CompatibilityStatus): string {
  switch (status) {
    case "compatible":
      return "Compatible";
    case "partially_compatible":
      return "Partially compatible";
    case "incompatible":
      return "Incompatible";
    case "missing_values":
      return "Missing values";
    default:
      return status;
  }
}
