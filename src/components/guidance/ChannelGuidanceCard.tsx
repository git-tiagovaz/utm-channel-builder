"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChannelId } from "@/lib/channelRules";
import type { TrafficDimensions } from "@/lib/channelRules";
import type { ChannelCompatibilityResult } from "@/types/channelEngine";
import { buildChannelGuidance } from "@/lib/channelGuidance";
import { checkChannelCompatibility } from "@/lib/channelCompatibility";
import { compatibilityBadgeShortLabel } from "@/lib/compatibilityUi";
import { RuleEvaluationContent } from "@/components/guidance/RuleEvaluationDetails";
import { cn } from "@/lib/utils";

type Props = {
  channel: ChannelId | null;
  traffic?: TrafficDimensions;
  /**
   * When provided (e.g. Step 2 / 3 already computed), avoids duplicate `checkChannelCompatibility` calls.
   * Must match `channel` + `traffic` if both are set.
   */
  compatibilityResult?: ChannelCompatibilityResult | null;
  className?: string;
};

function resolveCompatibility(
  channel: ChannelId | null,
  traffic: TrafficDimensions | undefined,
  precomputed: ChannelCompatibilityResult | null | undefined,
): ChannelCompatibilityResult | null {
  if (precomputed != null) return precomputed;
  if (!channel || traffic === undefined) return null;
  return checkChannelCompatibility(channel, traffic);
}

export function ChannelGuidanceCard({ channel, traffic, compatibilityResult, className }: Props) {
  if (!channel) {
    return (
      <Card className={cn("border-dashed", className)}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Channel Guidance</CardTitle>
          <CardDescription>How this channel is defined in GA4</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Select a channel to see rule-based guidance for utm_source, utm_medium, and utm_campaign.
        </CardContent>
      </Card>
    );
  }

  const guidance = buildChannelGuidance(channel);
  const compat = resolveCompatibility(channel, traffic, compatibilityResult ?? undefined);
  const whyEval = compat?.evaluation ?? null;

  const compatLabel = compat ? compatibilityBadgeShortLabel(compat.compatibilityStatus) : null;

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Channel Guidance</CardTitle>
        <CardDescription>How this channel is defined in GA4</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        <section>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Rule summary
          </h4>
          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
            {guidance.ruleSummaryLines.map((line, i) => (
              <li key={`rs-${i}`}>{line}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{guidance.logicExplanation}</p>
        </section>

        <section>
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recommended UTM pattern
          </h4>
          <ul className="space-y-1 font-mono text-xs text-foreground">
            {guidance.recommendedPatternLines.map((line, i) => (
              <li key={`rp-${i}`}>{line}</li>
            ))}
          </ul>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {guidance.fieldPriorities.map((fp, i) => (
              <li key={`fp-${i}`}>
                <span className="font-semibold text-foreground">{fp.field}</span> — {fp.detail}
              </li>
            ))}
          </ul>
        </section>

        {compat && (
          <section>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Current compatibility
            </h4>
            <p className="text-xs font-medium capitalize text-foreground">{compatLabel}</p>
            <p className="mt-1 text-xs text-muted-foreground">{compat.evaluation.overallExplanation}</p>
            {compat.matchedRules.length > 0 && (
              <p className="mt-2 text-xs text-emerald-900">
                <span className="font-semibold">Satisfied: </span>
                {compat.matchedRules.join("; ")}
              </p>
            )}
            {compat.missingRules.length > 0 && (
              <p className="mt-1 text-xs text-amber-950">
                <span className="font-semibold">Still needed: </span>
                {compat.missingRules.join("; ")}
              </p>
            )}
          </section>
        )}

        {compat && compat.recommendations.length > 0 && (
          <section>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Suggestions to improve mapping
            </h4>
            <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
              {compat.recommendations.slice(0, 6).map((r, i) => (
                <li key={`rec-${i}`}>{r}</li>
              ))}
            </ul>
          </section>
        )}

        {guidance.exampleValues.length > 0 && (
          <section>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Example values (from rules)
            </h4>
            <p className="break-words font-mono text-xs text-foreground">
              {guidance.exampleValues.join(", ")}
            </p>
          </section>
        )}

        {guidance.fragilityWarnings.length > 0 && (
          <section className="rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
            {guidance.fragilityWarnings.map((w, i) => (
              <p key={`fw-${i}`}>{w}</p>
            ))}
          </section>
        )}

        {whyEval && (
          <details className="group rounded-md border border-border bg-muted/20">
            <summary className="cursor-pointer list-none px-3 py-2 text-xs font-medium text-primary [&::-webkit-details-marker]:hidden">
              <span className="underline-offset-2 group-open:underline">Why?</span>
              <span className="ml-1 text-muted-foreground">— rule logic detail</span>
            </summary>
            <div className="border-t border-border px-3 pb-3 pt-2">
              <RuleEvaluationContent evaluation={whyEval} />
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
