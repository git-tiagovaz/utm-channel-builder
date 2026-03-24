/**
 * Mock traffic rows + example guidance / match / compatibility outputs for documentation and tests.
 * Run: `npx ts-node --compiler-options '{"module":"CommonJS"}' src/lib/examples/channelMockExamples.ts` (if ts-node added),
 * or import `MOCK_CHANNEL_EXAMPLE_REPORTS` in a unit test.
 */

import type { TrafficDimensions } from "@/lib/channelRules";
import { buildChannelGuidance } from "@/lib/channelGuidance";
import { checkChannelCompatibility } from "@/lib/channelCompatibility";
import { evaluateChannelMatch } from "@/lib/ruleEngine";
import type { ChannelId } from "@/lib/channelRules";

/** Synthetic spreadsheet-style hints / UTMs */
export const MOCK_ROWS = {
  /** Good Paid Social–style tagging */
  paidSocialGood: {
    source: "instagram",
    medium: "paid_social",
    campaign: "spring_launch",
  } satisfies TrafficDimensions,

  /** Wrong medium for “Paid Social” selection — illustrates mismatch */
  paidSocialWrongMedium: {
    source: "google",
    medium: "cpc",
    campaign: "brand",
  } satisfies TrafficDimensions,

  /** Paid Audio: medium OK, source missing DP */
  paidAudioPartial: {
    source: "spotify",
    medium: "paid_audio",
    campaign: "podcast_q1",
  } satisfies TrafficDimensions,

  /** Paid Audio: both groups satisfied */
  paidAudioGood: {
    source: "show_DP_us",
    medium: "paid_audio",
    campaign: "audio_q1",
  } satisfies TrafficDimensions,

  /** Email-like lifecycle tagging */
  emailGood: {
    source: "lifecycle",
    medium: "email",
    campaign: "welcome_series",
  } satisfies TrafficDimensions,

  /** QR: medium/source not aligned with QR rules */
  qrWeak: {
    source: "print",
    medium: "display",
    campaign: "store_poster",
  } satisfies TrafficDimensions,

  /** QR: medium starts with qr_ */
  qrGood: {
    source: "retail",
    medium: "qr_store_window",
    campaign: "winter",
  } satisfies TrafficDimensions,
} as const;

export type MockExampleReport = {
  channel: ChannelId;
  mockRowLabel: keyof typeof MOCK_ROWS;
  traffic: TrafficDimensions;
  guidance: ReturnType<typeof buildChannelGuidance>;
  match: ReturnType<typeof evaluateChannelMatch>;
  compatibility: ReturnType<typeof checkChannelCompatibility>;
};

function report(
  channel: ChannelId,
  mockRowLabel: keyof typeof MOCK_ROWS,
  traffic: TrafficDimensions,
): MockExampleReport {
  return {
    channel,
    mockRowLabel,
    traffic,
    guidance: buildChannelGuidance(channel),
    match: evaluateChannelMatch(channel, traffic),
    compatibility: checkChannelCompatibility(channel, traffic),
  };
}

/** Curated examples for Paid Social, Paid Audio, Email, QR Code */
export const MOCK_CHANNEL_EXAMPLE_REPORTS: MockExampleReport[] = [
  report("Paid Social", "paidSocialGood", MOCK_ROWS.paidSocialGood),
  report("Paid Social", "paidSocialWrongMedium", MOCK_ROWS.paidSocialWrongMedium),
  report("Paid Audio", "paidAudioGood", MOCK_ROWS.paidAudioGood),
  report("Paid Audio", "paidAudioPartial", MOCK_ROWS.paidAudioPartial),
  report("Email", "emailGood", MOCK_ROWS.emailGood),
  report("QR Code", "qrGood", MOCK_ROWS.qrGood),
  report("QR Code", "qrWeak", MOCK_ROWS.qrWeak),
];
