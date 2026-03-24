"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";
import { StepIndicator } from "@/components/wizard/StepIndicator";
import { Step1Input } from "@/components/wizard/Step1Input";
import { Step2Channels } from "@/components/wizard/Step2Channels";
import { ReviewTable } from "@/components/review/ReviewTable";
import { Step3GuidanceSidebar } from "@/components/guidance/Step3GuidanceSidebar";
import { Step4Export } from "@/components/wizard/Step4Export";
import { StickyActions, ActionButton } from "@/components/wizard/StickyActions";
import { useAppStore } from "@/store/appStore";
import type { StepId } from "@/types";

export default function HomePage() {
  const step = useAppStore((s) => s.step);
  const setStep = useAppStore((s) => s.setStep);
  const generateReview = useAppStore((s) => s.generateReview);
  const reset = useAppStore((s) => s.reset);
  const inputMode = useAppStore((s) => s.inputMode);
  const rawRecords = useAppStore((s) => s.rawRecords);
  const parsedRows = useAppStore((s) => s.parsedRows);
  const columnMapping = useAppStore((s) => s.columnMapping);

  const step1Continue = useRef<() => void>(() => {});
  const bindStep1 = useCallback((fn: () => void) => {
    step1Continue.current = fn;
  }, []);

  const go = (s: StepId) => () => setStep(s);

  const handleGenerate = () => {
    if (inputMode === "file") {
      if (!columnMapping.url) {
        toast.error("Map the URL column before generating.");
        return;
      }
      if (rawRecords.length === 0) {
        toast.error("No file rows loaded.");
        return;
      }
    } else if (parsedRows.length === 0) {
      toast.error("Add a URL on step 1 first.");
      return;
    }
    const ok = generateReview();
    if (!ok) {
      toast.error(
        "Could not generate the review table. Map a URL column (file), ensure rows exist, and select a channel for every row (bulk channel or per-row assignment / file channel column).",
      );
      return;
    }
    toast.success("Review table updated.");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-10 md:px-6">
        <header className="mb-10 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Marketing operations</p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            UTM Channel Builder
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Build GA4-aligned UTM links from a strict channel map. Import spreadsheets, assign channels in bulk or per
            row, edit proposals, then export CSV or Excel for stakeholders.
          </p>
          <StepIndicator step={step} />
        </header>

        {step === 1 && <Step1Input bindContinue={bindStep1} onAdvance={() => setStep(2)} />}

        {step === 2 && <Step2Channels />}

        {step === 3 && (
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Review & edit</h2>
              <p className="text-sm text-muted-foreground">
                Adjust UTMs before export. Channel Guidance explains GA4 rule logic for the selected row; GA4 mapping
                shows whether current values satisfy the selected channel.
              </p>
            </div>
            <div className="grid gap-6 lg:grid-cols-[1fr_minmax(280px,340px)] lg:items-start">
              <ReviewTable />
              <Step3GuidanceSidebar />
            </div>
          </section>
        )}

        {step === 4 && <Step4Export />}
      </div>

      <StickyActions>
        {step === 1 && (
          <>
            <ActionButton type="button" variant="ghost" onClick={() => reset()}>
              Reset
            </ActionButton>
            <ActionButton type="button" onClick={() => step1Continue.current()}>
              Continue
            </ActionButton>
          </>
        )}
        {step === 2 && (
          <>
            <ActionButton type="button" variant="secondary" onClick={go(1)}>
              Back
            </ActionButton>
            <ActionButton type="button" onClick={handleGenerate}>
              Generate &amp; review
            </ActionButton>
          </>
        )}
        {step === 3 && (
          <>
            <ActionButton type="button" variant="secondary" onClick={go(2)}>
              Back
            </ActionButton>
            <ActionButton type="button" onClick={go(4)}>
              Continue to export
            </ActionButton>
          </>
        )}
        {step === 4 && (
          <>
            <ActionButton type="button" variant="secondary" onClick={go(3)}>
              Back
            </ActionButton>
            <ActionButton type="button" variant="outline" onClick={() => reset()}>
              New project
            </ActionButton>
          </>
        )}
      </StickyActions>
    </div>
  );
}
