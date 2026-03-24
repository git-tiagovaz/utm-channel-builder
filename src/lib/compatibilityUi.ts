import type { CompatibilityStatus } from "@/types/channelEngine";

/**
 * Short labels for GA4 mapping badges (UI). Maps engine `CompatibilityStatus` → display text.
 */
export function compatibilityBadgeShortLabel(status: CompatibilityStatus): string {
  switch (status) {
    case "compatible":
      return "compatible";
    case "partially_compatible":
      return "partial";
    case "incompatible":
      return "incompatible";
    case "missing_values":
      return "missing";
    default:
      return status;
  }
}

/** When no channel is resolved for a row (Step 2). */
export const NO_CHANNEL_BADGE_LABEL = "missing";

export function compatibilityBadgeClassName(status: CompatibilityStatus): string {
  switch (status) {
    case "compatible":
      return "bg-emerald-100 text-emerald-900";
    case "partially_compatible":
      return "bg-amber-100 text-amber-900";
    case "incompatible":
      return "bg-red-100 text-red-900";
    case "missing_values":
      return "bg-slate-100 text-slate-800";
    default:
      return "bg-muted text-foreground";
  }
}
