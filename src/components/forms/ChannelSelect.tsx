"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CHANNEL_IDS, type ChannelId } from "@/lib/channelRules";

export function ChannelSelect({
  value,
  onChange,
  placeholder = "Select channel",
  className,
  allowClear = true,
}: {
  value: ChannelId | null;
  onChange: (v: ChannelId | null) => void;
  placeholder?: string;
  className?: string;
  /** When false (e.g. step 2), user must pick a channel — no “None” option. */
  allowClear?: boolean;
}) {
  return (
    <Select
      value={allowClear ? (value ?? "__none__") : (value ?? undefined)}
      onValueChange={(v) => {
        if (!allowClear) {
          onChange(v as ChannelId);
          return;
        }
        onChange(v === "__none__" ? null : (v as ChannelId));
      }}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowClear && <SelectItem value="__none__">— None —</SelectItem>}
        {CHANNEL_IDS.map((c) => (
          <SelectItem key={c} value={c}>
            {c}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
