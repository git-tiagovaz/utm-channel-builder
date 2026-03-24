/**
 * Maps authoritative `Ga4Condition` values to `NormalizedCondition` for configs, guidance, and copy.
 * Evaluation semantics remain in `evaluateCondition` (channelRules).
 */

import type { Ga4Condition } from "@/lib/channelRules";
import type { NormalizedCondition } from "@/types/channelEngine";

export function normalizeGa4Condition(c: Ga4Condition): NormalizedCondition {
  switch (c.kind) {
    case "source_contains":
      return {
        field: "source",
        operator: "contains",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "source_not_contains":
      return {
        field: "source",
        operator: "notContains",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "medium_contains":
      return {
        field: "medium",
        operator: "contains",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "medium_not_contains":
      return {
        field: "medium",
        operator: "notContains",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "campaign_contains":
      return {
        field: "campaign",
        operator: "contains",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "campaign_equals":
      return {
        field: "campaign",
        operator: "equals",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "medium_equals":
      return {
        field: "medium",
        operator: "equals",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "source_equals":
      return {
        field: "source",
        operator: "equals",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "source_equals_regex":
      return { field: "source", operator: "regex", pattern: `^${c.pattern}$` };
    case "medium_equals_regex":
      return { field: "medium", operator: "regex", pattern: `^${c.pattern}$` };
    case "source_regex":
      return { field: "source", operator: "regex", pattern: c.pattern };
    case "medium_begins":
      return {
        field: "medium",
        operator: "startsWith",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "source_begins":
      return {
        field: "source",
        operator: "startsWith",
        value: c.value,
        caseInsensitive: c.caseInsensitive,
      };
    case "utm_only_unverifiable":
      return {
        field: "source",
        operator: "unverifiable",
        note: c.note,
      };
    default: {
      const _x: never = c;
      return _x;
    }
  }
}

export function describeNormalizedCondition(n: NormalizedCondition): string {
  if (n.operator === "unverifiable") {
    return `Non-UTM / GA4-only signal (${n.note ?? "unverifiable from UTM data alone"})`;
  }
  const field =
    n.field === "source" ? "utm_source" : n.field === "medium" ? "utm_medium" : "utm_campaign";
  const ci = n.caseInsensitive !== false ? " (case-insensitive)" : "";
  switch (n.operator) {
    case "contains":
      return `${field} contains "${n.value}"${ci}`;
    case "notContains":
      return `${field} does not contain "${n.value}"${ci}`;
    case "equals":
      return `${field} equals "${n.value}"${ci}`;
    case "startsWith":
      return `${field} starts with "${n.value}"${ci}`;
    case "regex":
      return `${field} matches pattern /${n.pattern ?? ""}/i`;
    default:
      return JSON.stringify(n);
  }
}
