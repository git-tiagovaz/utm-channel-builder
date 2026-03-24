"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function StickyActions({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-white/95 px-4 py-3 shadow-[0_-4px_24px_rgba(15,23,42,0.08)] backdrop-blur supports-[backdrop-filter]:bg-white/80",
        className,
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
}

export function ActionButton(props: React.ComponentProps<typeof Button>) {
  return <Button {...props} />;
}
