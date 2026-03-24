import type { ChannelId } from "@/lib/channelRules";
import type { RowMetadata } from "@/types";
import { formatCampaignSlug } from "@/lib/urlUtils";

export type GeneratorInput = {
  channel: ChannelId;
  meta: RowMetadata;
  /** User-selected social / AI platform when required */
  socialPlatform?: string;
  /** Optional campaign naming preset (slug prefix) */
  campaignPreset?: string;
};

export type GeneratedUtm = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content?: string;
  utm_term?: string;
};

const SOCIAL_HINTS: { pattern: RegExp; platform: string }[] = [
  { pattern: /facebook|fb\b|meta\b/i, platform: "facebook" },
  { pattern: /instagram|ig\b/i, platform: "instagram" },
  { pattern: /tiktok|tt\b/i, platform: "tiktok" },
  { pattern: /pinterest|pin\b/i, platform: "pinterest" },
  { pattern: /linkedin/i, platform: "linkedin" },
  { pattern: /youtube|yt\b/i, platform: "youtube" },
  { pattern: /twitter|x\.com|\bx\b/i, platform: "twitter" },
  { pattern: /snapchat/i, platform: "snapchat" },
];

export function inferSocialPlatformFromText(text: string | undefined): string | undefined {
  if (!text) return undefined;
  for (const { pattern, platform } of SOCIAL_HINTS) {
    if (pattern.test(text)) return platform;
  }
  return undefined;
}

function pickCampaign(meta: RowMetadata, preset?: string): string {
  const pre = preset?.trim() ? `${preset.trim()}_` : "";
  const raw = meta.campaign_name?.trim();
  if (raw) return formatCampaignSlug(`${pre}${raw}`);
  if (preset?.trim()) return formatCampaignSlug(preset.trim());
  return "campaign";
}

function cleanSource(s: string | undefined): string | undefined {
  const t = s?.trim();
  if (!t) return undefined;
  return t
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_.\-]/gi, "");
}

/**
 * Default UTM proposals per channel (aligned with GA4 replication guidance in the brief).
 */
export function generateDefaultUtms(input: GeneratorInput): GeneratedUtm {
  const { channel, meta } = input;
  const campaign = pickCampaign(meta, input.campaignPreset);
  const metaSource = cleanSource(meta.source) ?? meta.source?.trim();
  const inferredSocial =
    input.socialPlatform?.trim() ||
    inferSocialPlatformFromText(meta.source) ||
    inferSocialPlatformFromText(meta.campaign_name) ||
    inferSocialPlatformFromText(meta.medium);

  const base = (): GeneratedUtm => ({
    utm_source: "",
    utm_medium: "",
    utm_campaign: campaign,
    utm_content: meta.content?.trim() || undefined,
    utm_term: meta.term?.trim() || undefined,
  });

  switch (channel) {
    case "Paid Affiliates":
      return {
        ...base(),
        utm_medium: "rakuten",
        utm_source: metaSource || "partnerize",
      };
    case "Organic Search":
      return {
        ...base(),
        utm_medium: "organic_shopping",
        utm_source: "google",
      };
    case "Paid Search":
      return {
        ...base(),
        utm_medium: "paid_search",
        utm_source: "google",
      };
    case "Paid Social":
      return {
        ...base(),
        utm_medium: "paid_social",
        utm_source: inferredSocial || "social",
      };
    case "Paid Audio":
      return {
        ...base(),
        utm_medium: "paid_audio",
        utm_source: "dp",
      };
    case "Paid Video":
      return {
        ...base(),
        utm_medium: "paid_video",
        utm_source: "olv",
      };
    case "Paid Display":
      return {
        ...base(),
        utm_medium: "paid_display",
        utm_source: "dp",
      };
    case "Paid Partnership":
      return {
        ...base(),
        utm_medium: "paid_partnership",
        utm_source: "cont_partner",
      };
    case "Paid Influencers": {
      const raw = meta.source?.trim();
      const name = raw ? cleanSource(raw) || raw.toLowerCase().replace(/\s+/g, "_") : "influencer";
      return {
        ...base(),
        utm_medium: "influencer",
        utm_source: name,
      };
    }
    case "Organic Social":
      return {
        ...base(),
        utm_medium: "organic_social",
        utm_source: inferredSocial || "social",
      };
    case "Email":
      return {
        ...base(),
        utm_medium: "email",
        utm_source: "lifecycle",
      };
    case "Paid Email":
      return {
        ...base(),
        utm_medium: "paid_email",
        utm_source: "paid_email",
      };
    case "QR Code":
      return {
        ...base(),
        utm_medium: "qr_print",
        utm_source: "qrcode",
      };
    case "Referral":
      return {
        ...base(),
        utm_medium: "referral",
        utm_source: metaSource || "referral",
      };
    case "Direct":
      return {
        utm_source: meta.source?.trim() || "",
        utm_medium: meta.medium?.trim() || "",
        utm_campaign: meta.campaign_name?.trim() ? campaign : "",
        utm_content: meta.content?.trim() || undefined,
        utm_term: meta.term?.trim() || undefined,
      };
    case "SMS":
      return {
        ...base(),
        utm_medium: "sms",
        utm_source: "attentive",
      };
    case "Paid Other":
      return {
        ...base(),
        utm_medium: "cpm",
        utm_source: "paid_other",
      };
    case "AI Platforms":
      return {
        ...base(),
        utm_medium: "referral",
        utm_source: metaSource || input.socialPlatform?.trim() || "chatgpt",
      };
    default:
      return base();
  }
}
