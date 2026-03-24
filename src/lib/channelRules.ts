/**
 * GA4 custom channel definitions (reference) + default UTM proposals for link building.
 * Maintain channel list and generation defaults here; classification rules drive validation warnings.
 */

export const CHANNEL_IDS = [
  "Paid Affiliates",
  "Organic Search",
  "Paid Search",
  "Paid Social",
  "Paid Audio",
  "Paid Video",
  "Paid Display",
  "Paid Partnership",
  "Paid Influencers",
  "Organic Social",
  "Email",
  "Paid Email",
  "QR Code",
  "Referral",
  "Direct",
  "SMS",
  "Paid Other",
  "AI Platforms",
] as const;

export type ChannelId = (typeof CHANNEL_IDS)[number];

/** --- GA4 rule primitives (evaluated on utm_source / utm_medium / utm_campaign) --- */

export type TrafficDimensions = {
  source: string;
  medium: string;
  campaign: string;
};

/** Single predicate evaluated against utm_source / utm_medium / utm_campaign. */
export type Ga4Condition =
  | { kind: "source_contains"; value: string; caseInsensitive?: boolean }
  | { kind: "source_not_contains"; value: string; caseInsensitive?: boolean }
  | { kind: "medium_contains"; value: string; caseInsensitive?: boolean }
  | { kind: "medium_not_contains"; value: string; caseInsensitive?: boolean }
  | { kind: "campaign_contains"; value: string; caseInsensitive?: boolean }
  | { kind: "campaign_equals"; value: string; caseInsensitive?: boolean }
  | { kind: "medium_equals"; value: string; caseInsensitive?: boolean }
  | { kind: "source_equals"; value: string; caseInsensitive?: boolean }
  | { kind: "source_equals_regex"; pattern: string }
  | { kind: "medium_equals_regex"; pattern: string }
  | { kind: "source_regex"; pattern: string }
  | { kind: "medium_begins"; value: string; caseInsensitive?: boolean }
  | { kind: "source_begins"; value: string; caseInsensitive?: boolean }
  | { kind: "utm_only_unverifiable"; note: string };

/** OR of conditions */
export type Ga4OrGroup = { anyOf: Ga4Condition[] };

/**
 * Rule: OR of groups, except when `allOfGroups` is set (every group must match).
 * Organic Search & Paid Audio use AND between two OR-groups per GA4 spec.
 */
export type ChannelGa4Rule =
  | { type: "or"; groups: Ga4OrGroup[] }
  | { type: "and"; groups: Ga4OrGroup[] };

function norm(s: string, ci: boolean): string {
  return ci ? s.toLowerCase() : s;
}

function isCi(c: { caseInsensitive?: boolean }): boolean {
  return c.caseInsensitive !== false;
}

export function evaluateCondition(c: Ga4Condition, d: TrafficDimensions): boolean {
  const src = d.source;
  const med = d.medium;
  const camp = d.campaign;
  switch (c.kind) {
    case "source_contains": {
      const ci = isCi(c);
      return norm(src, ci).includes(norm(c.value, ci));
    }
    case "source_not_contains": {
      const ci = isCi(c);
      return !norm(src, ci).includes(norm(c.value, ci));
    }
    case "medium_contains": {
      const ci = isCi(c);
      return norm(med, ci).includes(norm(c.value, ci));
    }
    case "medium_not_contains": {
      const ci = isCi(c);
      return !norm(med, ci).includes(norm(c.value, ci));
    }
    case "campaign_contains": {
      const ci = isCi(c);
      return norm(camp, ci).includes(norm(c.value, ci));
    }
    case "campaign_equals": {
      const ci = isCi(c);
      const a = norm(camp, ci);
      const b = norm(c.value, ci);
      return a === b;
    }
    case "medium_equals": {
      const ci = isCi(c);
      const a = norm(med, ci);
      const b = norm(c.value, ci);
      return a === b;
    }
    case "source_equals": {
      const ci = isCi(c);
      const a = norm(src, ci);
      const b = norm(c.value, ci);
      return a === b;
    }
    case "source_equals_regex":
      return new RegExp(`^${c.pattern}$`, "i").test(src);
    case "medium_equals_regex":
      return new RegExp(`^${c.pattern}$`, "i").test(med);
    case "source_regex":
      return new RegExp(c.pattern, "i").test(src);
    case "medium_begins": {
      const ci = isCi(c);
      return norm(med, ci).startsWith(norm(c.value, ci));
    }
    case "source_begins": {
      const ci = isCi(c);
      return norm(src, ci).startsWith(norm(c.value, ci));
    }
    case "utm_only_unverifiable":
      return false;
    default:
      return false;
  }
}

function groupMatches(g: Ga4OrGroup, d: TrafficDimensions): boolean {
  return g.anyOf.some((c) => evaluateCondition(c, d));
}

export function channelRuleMatches(rule: ChannelGa4Rule, d: TrafficDimensions): boolean {
  if (rule.type === "or") {
    return rule.groups.some((g) => groupMatches(g, d));
  }
  return rule.groups.every((g) => groupMatches(g, d));
}

/**
 * Reference: GA4 custom channel logic (condensed into machine-readable rules).
 * Conditions referencing default_channel_group are marked unverifiable from UTM data alone.
 */
export const GA4_CHANNEL_RULES: Record<ChannelId, ChannelGa4Rule> = {
  "Paid Affiliates": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "source_contains", value: "dealmoon", caseInsensitive: true },
          { kind: "source_contains", value: "rakuten", caseInsensitive: true },
          { kind: "medium_contains", value: "rakuten", caseInsensitive: true },
          { kind: "source_contains", value: "cealmoon", caseInsensitive: true },
          { kind: "source_contains", value: "partnerize", caseInsensitive: true },
        ],
      },
    ],
  },
  "Organic Search": {
    type: "and",
    groups: [
      {
        anyOf: [
          { kind: "utm_only_unverifiable", note: "default_channel_group Organic Search" },
          { kind: "medium_contains", value: "organic_shopping", caseInsensitive: true },
          { kind: "campaign_equals", value: "Shopping Free Listings", caseInsensitive: true },
          { kind: "campaign_contains", value: "(organic)", caseInsensitive: true },
        ],
      },
      {
        anyOf: [
          { kind: "medium_not_contains", value: "cpc", caseInsensitive: true },
          { kind: "source_not_contains", value: "instagram", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Search": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "utm_only_unverifiable", note: "default_channel_group Paid Search" },
          { kind: "medium_contains", value: "paid_search", caseInsensitive: true },
          { kind: "utm_only_unverifiable", note: "default_channel_group Cross-network" },
          { kind: "source_contains", value: "bingAd", caseInsensitive: true },
          { kind: "medium_equals", value: "cpc", caseInsensitive: true },
          { kind: "source_contains", value: "_SE_", caseInsensitive: true },
          { kind: "source_contains", value: "cpc", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Social": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "source_contains", value: "bpo.smartone-group.com", caseInsensitive: true },
          { kind: "source_contains", value: "_SMpg_", caseInsensitive: true },
          { kind: "medium_equals", value: "paid_social_ar_direct", caseInsensitive: true },
          { kind: "medium_contains", value: "paidsocial", caseInsensitive: true },
          { kind: "medium_contains", value: "paid_social", caseInsensitive: true },
          { kind: "source_contains", value: "FB/IG", caseInsensitive: true },
          {
            kind: "source_regex",
            pattern: "Facebook_Puig|TikTok_Puig|Instagram_Puig|Pinterest_Puig",
          },
          { kind: "medium_equals", value: "paid", caseInsensitive: true },
          {
            kind: "source_regex",
            pattern: "ig|fb|Instagram_Feed|Instagram_Stories",
          },
        ],
      },
    ],
  },
  "Paid Audio": {
    type: "and",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "paid_audio", caseInsensitive: true },
          { kind: "medium_contains", value: "audioad", caseInsensitive: true },
        ],
      },
      {
        anyOf: [{ kind: "source_contains", value: "DP", caseInsensitive: true }],
      },
    ],
  },
  "Paid Video": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "source_contains", value: "_OLV_", caseInsensitive: true },
          { kind: "source_contains", value: "_OLVpg_", caseInsensitive: true },
          { kind: "medium_contains", value: "paid_video", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Display": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "paid_display", caseInsensitive: true },
          { kind: "source_contains", value: "DPpg", caseInsensitive: true },
          { kind: "source_contains", value: "DP", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Partnership": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "pp_", caseInsensitive: true },
          { kind: "medium_contains", value: "paid_partnership", caseInsensitive: true },
          { kind: "source_contains", value: "_CONT_", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Influencers": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "influencer", caseInsensitive: true },
          { kind: "medium_contains", value: "_INF_", caseInsensitive: true },
          { kind: "source_contains", value: "influencer", caseInsensitive: true },
        ],
      },
    ],
  },
  "Organic Social": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "utm_only_unverifiable", note: "default_channel_group Organic Social" },
          { kind: "medium_contains", value: "organic_social", caseInsensitive: true },
          { kind: "source_contains", value: "organic_social", caseInsensitive: true },
          { kind: "source_contains", value: "dash hudson", caseInsensitive: true },
          { kind: "utm_only_unverifiable", note: "default_channel_group Organic Shopping" },
          { kind: "source_contains", value: "IGShopping", caseInsensitive: true },
        ],
      },
    ],
  },
  Email: {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "email", caseInsensitive: true },
          {
            kind: "source_regex",
            pattern: "emailexponea|bloomreach|lifecycle",
          },
          { kind: "source_regex", pattern: ".*exponea.*" },
          { kind: "utm_only_unverifiable", note: "default_channel_group Email" },
          { kind: "source_contains", value: "newsletter", caseInsensitive: true },
          { kind: "medium_contains", value: "newletter", caseInsensitive: true },
          { kind: "medium_equals", value: "mail", caseInsensitive: true },
          { kind: "source_equals", value: "mail", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Email": {
    type: "or",
    groups: [
      {
        anyOf: [{ kind: "medium_contains", value: "paid_email", caseInsensitive: true }],
      },
    ],
  },
  "QR Code": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_begins", value: "qr_", caseInsensitive: true },
          { kind: "source_begins", value: "qr_", caseInsensitive: true },
          { kind: "source_contains", value: "qrcode", caseInsensitive: true },
        ],
      },
    ],
  },
  Referral: {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "utm_only_unverifiable", note: "default_channel_group Referral" },
          { kind: "medium_contains", value: "referral", caseInsensitive: true },
          { kind: "campaign_contains", value: "(referral)", caseInsensitive: true },
        ],
      },
    ],
  },
  Direct: {
    type: "or",
    groups: [{ anyOf: [{ kind: "utm_only_unverifiable", note: "fallback / no custom rule" }] }],
  },
  SMS: {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "medium_contains", value: "sms", caseInsensitive: true },
          { kind: "source_contains", value: "Attentive", caseInsensitive: true },
          { kind: "source_contains", value: "attentive", caseInsensitive: true },
        ],
      },
    ],
  },
  "Paid Other": {
    type: "or",
    groups: [
      {
        anyOf: [
          { kind: "utm_only_unverifiable", note: "default_channel_group Paid Other" },
          { kind: "medium_contains", value: "CPM", caseInsensitive: true },
        ],
      },
    ],
  },
  "AI Platforms": {
    type: "or",
    groups: [
      {
        anyOf: [
          {
            kind: "source_regex",
            pattern:
              "(.*\\.)?(chatgpt\\.com|perplexity|edgepilotedgeservices|copilot\\.microsoft\\.com|openai\\.com|gemini\\.google\\.com)",
          },
        ],
      },
    ],
  },
};
