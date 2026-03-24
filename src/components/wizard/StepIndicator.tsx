"use client";

import { cn } from "@/lib/utils";
import type { StepId } from "@/types";

const STEPS: { id: StepId; label: string }[] = [
  { id: 1, label: "Input" },
  { id: 2, label: "Map & channel" },
  { id: 3, label: "Review" },
  { id: 4, label: "Export" },
];

export function StepIndicator({ step }: { step: StepId }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 md:gap-4">
      {STEPS.map((s, i) => {
        const active = s.id === step;
        const done = s.id < step;
        return (
          <li key={s.id} className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                done && "bg-primary text-primary-foreground",
                active && "bg-accent text-accent-foreground ring-2 ring-primary",
                !done && !active && "bg-muted text-muted-foreground",
              )}
            >
              {s.id}
            </span>
            <span
              className={cn(
                "hidden text-sm font-medium sm:inline",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {s.label}
            </span>
            {i < STEPS.length - 1 && (
              <span className="hidden h-px w-6 bg-border md:block" aria-hidden />
            )}
          </li>
        );
      })}
    </ol>
  );
}
