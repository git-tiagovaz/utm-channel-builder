"use client";

import { useAppStore } from "@/store/appStore";
import { ChannelGuidanceCard } from "@/components/guidance/ChannelGuidanceCard";
import { trafficFromUtm } from "@/lib/validation";
import { checkChannelCompatibility } from "@/lib/channelCompatibility";

export function Step3GuidanceSidebar() {
  const rows = useAppStore((s) => s.reviewRows);
  const focusId = useAppStore((s) => s.reviewFocusRowId);

  const row = rows.find((r) => r.id === focusId) ?? rows[0] ?? null;
  if (!row) return null;

  const traffic = trafficFromUtm(row.utm);

  const compatibilityResult =
    row.selectedChannel !== null
      ? checkChannelCompatibility(row.selectedChannel, traffic)
      : undefined;

  return (
    <div className="space-y-2 lg:sticky lg:top-4">
      <p className="text-xs text-muted-foreground">
        Click a row in the table to load its Channel Guidance. Compatibility uses the current utm_source, utm_medium,
        and utm_campaign values for that row.
      </p>
      <ChannelGuidanceCard
        channel={row.selectedChannel}
        traffic={traffic}
        compatibilityResult={compatibilityResult}
      />
    </div>
  );
}
