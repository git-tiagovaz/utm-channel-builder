import { type ChannelId } from "@/lib/channelRules";
import type { GeneratedUtm } from "@/lib/utmGenerator";
import type { RowMetadata, RowValidation, ValidationFinding, ValidationLevel } from "@/types";
import { buildTaggedUrl, detectConflictingUtms, isLikelyAbsoluteHttpUrl } from "@/lib/urlUtils";
import { evaluateChannelRuleBoolean } from "@/lib/ruleEngine";
import { checkChannelCompatibility } from "@/lib/channelCompatibility";

export function trafficFromUtm(utm: GeneratedUtm) {
  return {
    source: utm.utm_source,
    medium: utm.utm_medium,
    campaign: utm.utm_campaign,
  };
}

/** Proposed dimensions from spreadsheet / step 1 hints (before full UTM generation). */
export function trafficFromRowMeta(meta: RowMetadata) {
  return {
    source: meta.source ?? "",
    medium: meta.medium ?? "",
    campaign: meta.campaign_name ?? "",
  };
}

/** True if proposed UTMs satisfy the documented GA4 rule signals for the selected channel. */
export function utmsMatchGa4Channel(channel: ChannelId, utm: GeneratedUtm): boolean {
  return evaluateChannelRuleBoolean(channel, trafficFromUtm(utm));
}

export function validateReviewRow(args: {
  originalUrl: string;
  channel: ChannelId | null;
  utm: GeneratedUtm;
  overwriteUtms: boolean;
}): RowValidation {
  const findings: ValidationFinding[] = [];
  let level: ValidationLevel = "ok";

  const push = (issue: string, recommendation: string, lv: ValidationLevel) => {
    findings.push({ issue, recommendation });
    if (lv === "error") level = "error";
    else if (lv === "warning" && level !== "error") level = "warning";
  };

  if (!args.channel) {
    push(
      "No marketing channel selected.",
      "Choose a channel from the Channel dropdown for this row.",
      "error",
    );
    return { level, findings };
  }

  if (!isLikelyAbsoluteHttpUrl(args.originalUrl)) {
    push(
      "URL is not a valid absolute http(s) address.",
      "Use a full URL starting with http:// or https:// (including path if needed).",
      "error",
    );
  }

  if (!args.overwriteUtms) {
    const { hasConflict, keys } = detectConflictingUtms(args.originalUrl, {
      utm_source: args.utm.utm_source,
      utm_medium: args.utm.utm_medium,
      utm_campaign: args.utm.utm_campaign,
      utm_content: args.utm.utm_content,
      utm_term: args.utm.utm_term,
    });
    if (hasConflict) {
      push(
        `Destination URL already contains different UTM values (${keys.join(", ")}).`,
        'Enable "Overwrite existing UTMs" on step 2, or remove/edit the existing UTM query parameters on the original URL.',
        "warning",
      );
    }
  }

  if (args.channel === "Direct") {
    const hasUtm =
      args.utm.utm_source?.trim() ||
      args.utm.utm_medium?.trim() ||
      args.utm.utm_campaign?.trim();
    if (!hasUtm) {
      push(
        "Direct traffic: all UTM fields are empty.",
        "This matches default untagged Direct; add UTMs only if you intentionally want tagged Direct links.",
        "warning",
      );
    }
  } else {
    if (!args.utm.utm_campaign?.trim()) {
      push(
        "utm_campaign is missing.",
        "Enter a campaign name in utm_campaign (required for non-Direct channels).",
        "error",
      );
    }
    if (!args.utm.utm_source?.trim() || !args.utm.utm_medium?.trim()) {
      push(
        "utm_source and/or utm_medium is missing.",
        "Fill both so channel attribution and GA4 channel rules can classify this traffic correctly.",
        "warning",
      );
    }
  }

  if (args.channel !== "Direct") {
    const compat = checkChannelCompatibility(args.channel, trafficFromUtm(args.utm));
    if (!compat.compatible) {
      const detail = compat.warnings[0] ?? compat.evaluation.overallExplanation;
      const fix =
        compat.recommendations.slice(0, 3).join(" ") ||
        "Adjust utm_source, utm_medium, and utm_campaign to satisfy the documented rule groups for this channel.";
      push(detail, fix, "warning");
    }
  }

  try {
    buildTaggedUrl(args.originalUrl, args.utm, { overwriteExistingUtms: args.overwriteUtms });
  } catch {
    push(
      "The final tagged URL could not be built.",
      "Check the original URL and each UTM field for invalid characters, spaces, or broken encoding.",
      "error",
    );
  }

  return { level, findings };
}

export function validationStatusLabel(v: RowValidation): string {
  if (v.level === "error") return "Error";
  if (v.level === "warning") return "Warning";
  return "OK";
}

/** Human-readable export text: each finding as issue + fix guidance. */
export function formatValidationForExport(v: RowValidation): string {
  if (v.findings.length === 0) return "";
  return v.findings
    .map((f) => `Issue: ${f.issue} — Fix: ${f.recommendation}`)
    .join(" | ");
}
