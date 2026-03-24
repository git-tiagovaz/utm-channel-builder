/**
 * Normalized catalog derived from `GA4_CHANNEL_RULES` (single source of truth in channelRules.ts).
 * Use for documentation, UI, and tooling that needs a stable shape without re-evaluating raw `kind` switches.
 */

import { CHANNEL_IDS, GA4_CHANNEL_RULES, type ChannelId } from "@/lib/channelRules";
import { normalizeGa4Condition } from "@/lib/ruleNormalization";
import type { NormalizedChannelRule, NormalizedChannelRulesCatalog } from "@/types/channelEngine";

function normalizeChannelRule(channel: ChannelId): NormalizedChannelRule {
  const rule = GA4_CHANNEL_RULES[channel];
  return {
    channel,
    interGroupLogic: rule.type,
    groups: rule.groups.map((g) => ({
      anyOf: g.anyOf.map(normalizeGa4Condition),
    })),
  };
}

function buildCatalog(): NormalizedChannelRulesCatalog {
  const out = {} as NormalizedChannelRulesCatalog;
  for (const id of CHANNEL_IDS) {
    out[id] = normalizeChannelRule(id);
  }
  return out;
}

/** Full normalized map (all channels). */
export const NORMALIZED_CHANNEL_RULES: NormalizedChannelRulesCatalog = buildCatalog();

export function getNormalizedRule(channel: ChannelId): NormalizedChannelRule {
  return NORMALIZED_CHANNEL_RULES[channel];
}
