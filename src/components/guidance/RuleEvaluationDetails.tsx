"use client";

import type { ChannelMatchEvaluation } from "@/types/channelEngine";

type Props = {
  evaluation: ChannelMatchEvaluation;
  className?: string;
};

/**
 * Presentational: renders structured `ChannelMatchEvaluation` (rule engine output).
 */
export function RuleEvaluationContent({ evaluation, className }: Props) {
  return (
    <div className={`space-y-3 text-xs ${className ?? ""}`}>
      {evaluation.groupResults.length === 0 ? (
        <p className="text-muted-foreground">{evaluation.overallExplanation}</p>
      ) : (
        evaluation.groupResults.map((g) => (
          <div key={g.groupIndex}>
            <p className="font-semibold text-foreground">
              Group {g.groupIndex + 1} {g.matched ? "(satisfied)" : "(not satisfied)"}
            </p>
            <ul className="mt-1 space-y-0.5 font-mono text-[11px] text-muted-foreground">
              {g.branchSummaries.map((b, i) => (
                <li key={`br-${g.groupIndex}-${i}`}>{b}</li>
              ))}
            </ul>
          </div>
        ))
      )}
      <p className="text-muted-foreground">{evaluation.overallExplanation}</p>
    </div>
  );
}
