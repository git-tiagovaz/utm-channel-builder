/**
 * Stakeholder-facing guidance derived from GA4_CHANNEL_RULES (single source of truth).
 */

import { GA4_CHANNEL_RULES, type ChannelId, type ChannelGa4Rule } from "@/lib/channelRules";
import { normalizeGa4Condition, describeNormalizedCondition } from "@/lib/ruleNormalization";
import type { ChannelGuidanceResult, NormalizedCondition } from "@/types/channelEngine";

/** @deprecated Use `ChannelGuidanceResult` from `@/types/channelEngine` */
export type ChannelGuidance = ChannelGuidanceResult;

function collectFromRule(rule: ChannelGa4Rule): {
  verifiable: NormalizedCondition[];
  unverifiableNotes: string[];
  totalBranches: number;
} {
  const verifiable: NormalizedCondition[] = [];
  const unverifiableNotes: string[] = [];
  let totalBranches = 0;

  for (const g of rule.groups) {
    for (const c of g.anyOf) {
      totalBranches += 1;
      if (c.kind === "utm_only_unverifiable") {
        unverifiableNotes.push(c.note);
        continue;
      }
      verifiable.push(normalizeGa4Condition(c));
    }
  }

  return { verifiable, unverifiableNotes, totalBranches };
}

function exampleFromCondition(n: NormalizedCondition): string | null {
  if (n.operator === "unverifiable") return null;
  if (n.value != null && n.value !== "") return n.value;
  if (n.pattern) return n.pattern;
  return null;
}

function buildRecommendedPatterns(
  channel: ChannelId,
  verifiable: NormalizedCondition[],
): string[] {
  const mediums = verifiable
    .filter((v) => v.field === "medium" && (v.operator === "contains" || v.operator === "equals"))
    .map((v) => v.value)
    .filter((x): x is string => Boolean(x));
  const sources = verifiable
    .filter((v) => v.field === "source" && (v.operator === "contains" || v.operator === "equals"))
    .map((v) => v.value)
    .filter((x): x is string => Boolean(x));

  const lines: string[] = [];
  const topMedium = mediums[0];
  const topSource = sources[0];

  if (topMedium) lines.push(`Consider utm_medium=${topMedium} (or another value allowed by the rule list).`);
  if (topSource) lines.push(`Consider utm_source=${topSource} (or another pattern allowed by the rule list).`);

  if (lines.length === 0 && verifiable.some((v) => v.field === "campaign")) {
    lines.push("This channel often depends on utm_campaign (see rule summary).");
  }

  if (lines.length === 0) {
    lines.push(`Follow the rule summary for ${channel}; no single default medium/source was extracted.`);
  }

  return lines;
}

function fieldPriorityFromVerifiable(
  verifiable: NormalizedCondition[],
): ChannelGuidanceResult["fieldPriorities"] {
  const src = verifiable.filter((v) => v.field === "source").length;
  const med = verifiable.filter((v) => v.field === "medium").length;
  const camp = verifiable.filter((v) => v.field === "campaign").length;
  const out: ChannelGuidanceResult["fieldPriorities"] = [];

  if (med >= src && med >= camp && med > 0) {
    out.push({
      field: "utm_medium",
      detail: `Most rule branches reference utm_medium (${med} branch${med === 1 ? "" : "es"} in this definition).`,
    });
  }
  if (src >= med && src >= camp && src > 0 && out.length < 2) {
    out.push({
      field: "utm_source",
      detail: `utm_source is heavily used (${src} branch${src === 1 ? "" : "es"}) for matching.`,
    });
  }
  if (camp > 0 && out.length < 2) {
    out.push({
      field: "utm_campaign",
      detail: "utm_campaign appears in this channel definition — include it for clarity and tracking.",
    });
  }

  if (out.length === 0) {
    out.push({
      field: "utm_medium",
      detail: "utm_medium is the usual primary signal for channel rules.",
    });
  }

  return out.slice(0, 3);
}

function logicNarrative(rule: ChannelGa4Rule): string {
  const inner = "Within each group, conditions are combined with OR (any branch can satisfy the group).";
  if (rule.type === "and") {
    return `This channel uses ${rule.groups.length} rule groups combined with AND logic — every group must be satisfied. ${inner}`;
  }
  if (rule.groups.length === 1) {
    return `This channel uses OR logic in a single group. ${inner}`;
  }
  return `This channel uses OR logic between ${rule.groups.length} groups — satisfying one group may be enough. ${inner}`;
}

function summarizeRule(rule: ChannelGa4Rule, channel: ChannelId): string[] {
  const { verifiable, unverifiableNotes } = collectFromRule(rule);
  const lines: string[] = [];

  if (rule.type === "and") {
    lines.push(
      `Matches when all ${rule.groups.length} groups are satisfied (see GA4 definition for ${channel}).`,
    );
  } else {
    lines.push(`Matches when at least one rule group is fully satisfied for ${channel}.`);
  }

  const byField = {
    source: verifiable.filter((v) => v.field === "source"),
    medium: verifiable.filter((v) => v.field === "medium"),
    campaign: verifiable.filter((v) => v.field === "campaign"),
  };

  if (byField.medium.length) {
    lines.push(
      `Common utm_medium signals include: ${[...new Set(byField.medium.map((m) => describeNormalizedCondition(m)))].slice(0, 5).join("; ")}`,
    );
  }
  if (byField.source.length) {
    lines.push(
      `Common utm_source signals include: ${[...new Set(byField.source.map((m) => describeNormalizedCondition(m)))].slice(0, 5).join("; ")}`,
    );
  }
  if (byField.campaign.length) {
    lines.push(
      `Campaign-related signals include: ${[...new Set(byField.campaign.map((m) => describeNormalizedCondition(m)))].slice(0, 4).join("; ")}`,
    );
  }

  if (unverifiableNotes.length) {
    lines.push(
      `This definition also references GA4-only signals that cannot be verified from UTMs alone: ${[...new Set(unverifiableNotes)].join("; ")}.`,
    );
  }

  return lines;
}

function fragility(totalBranches: number, unverifiableCount: number): string[] {
  const w: string[] = [];
  if (totalBranches >= 10) {
    w.push(
      "This channel has many alternative branches — the OR list is broad, so classification may depend on which branch matches first in GA4.",
    );
  }
  if (unverifiableCount > 0) {
    w.push(
      "Some branches rely on default channel group or non-UTM data — your link tags alone may not be enough to guarantee this channel in GA4.",
    );
  }
  return w;
}

export function buildChannelGuidance(channel: ChannelId): ChannelGuidanceResult {
  if (channel === "Direct") {
    return {
      channel: "Direct",
      ruleSummaryLines: [
        "Direct is the fallback when traffic does not match a higher-priority custom channel definition.",
      ],
      recommendedPatternLines: [
        "Leave UTMs empty for untagged Direct, or tag only if you intentionally want labeled Direct traffic.",
      ],
      fieldPriorities: [
        {
          field: "utm_medium",
          detail: "No specific UTM pattern is required for Direct in this ruleset.",
        },
      ],
      logicExplanation:
        "No OR/AND rule groups apply in this file — GA4 evaluates other channels first; Direct catches the remainder.",
      exampleValues: [],
      fragilityWarnings: [],
      unverifiableNotes: ["fallback / no custom rule"],
    };
  }

  const rule = GA4_CHANNEL_RULES[channel];
  const { verifiable, unverifiableNotes, totalBranches } = collectFromRule(rule);

  const exampleValues = [
    ...new Set(
      verifiable
        .map(exampleFromCondition)
        .filter((x): x is string => Boolean(x))
        .slice(0, 12),
    ),
  ];

  return {
    channel,
    ruleSummaryLines: summarizeRule(rule, channel),
    recommendedPatternLines: buildRecommendedPatterns(channel, verifiable),
    fieldPriorities: fieldPriorityFromVerifiable(verifiable),
    logicExplanation: logicNarrative(rule),
    exampleValues,
    fragilityWarnings: fragility(totalBranches, unverifiableNotes.length),
    unverifiableNotes: [...new Set(unverifiableNotes)],
  };
}
