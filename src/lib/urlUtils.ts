const UNSAFE_SLUG_CHARS = /[^a-z0-9_\-]/gi;

/**
 * Campaign slug: lowercase, trim, spaces → underscores, strip unsafe URL/query chars.
 */
export function formatCampaignSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(UNSAFE_SLUG_CHARS, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

export function encodeUtmValue(value: string): string {
  return encodeURIComponent(value);
}

export type ExistingUtm = Partial<
  Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "utm_term", string>
>;

export function parseExistingUtms(urlString: string): {
  baseWithoutQuery: string;
  searchParams: URLSearchParams;
  existing: ExistingUtm;
} {
  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    return {
      baseWithoutQuery: urlString,
      searchParams: new URLSearchParams(),
      existing: {},
    };
  }
  const params = new URLSearchParams(url.search);
  const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
  const existing: ExistingUtm = {};
  for (const k of keys) {
    const v = params.get(k);
    if (v != null && v !== "") existing[k] = v;
  }
  return { baseWithoutQuery: url.origin + url.pathname, searchParams: params, existing };
}

export function buildTaggedUrl(
  originalUrl: string,
  utm: {
    utm_source: string;
    utm_medium: string;
    utm_campaign: string;
    utm_content?: string;
    utm_term?: string;
  },
  options: { overwriteExistingUtms: boolean },
): string {
  let url: URL;
  try {
    url = new URL(originalUrl.trim());
  } catch {
    return originalUrl;
  }

  const params = new URLSearchParams(url.search);
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

  if (options.overwriteExistingUtms) {
    for (const k of utmKeys) {
      params.delete(k);
    }
  }

  const setIf = (key: string, value: string | undefined) => {
    if (value == null || value === "") return;
    if (!options.overwriteExistingUtms && params.has(key)) return;
    params.set(key, value);
  };

  setIf("utm_source", utm.utm_source);
  setIf("utm_medium", utm.utm_medium);
  setIf("utm_campaign", utm.utm_campaign);
  setIf("utm_content", utm.utm_content);
  setIf("utm_term", utm.utm_term);

  const qs = params.toString();
  url.search = qs ? `?${qs}` : "";
  return url.toString();
}

export function isLikelyAbsoluteHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function detectConflictingUtms(
  originalUrl: string,
  proposed: ExistingUtm,
): { hasConflict: boolean; keys: string[] } {
  let url: URL;
  try {
    url = new URL(originalUrl.trim());
  } catch {
    return { hasConflict: false, keys: [] };
  }
  const params = new URLSearchParams(url.search);
  const keys: string[] = [];
  (Object.keys(proposed) as (keyof ExistingUtm)[]).forEach((k) => {
    const p = proposed[k];
    if (!p) return;
    if (params.has(k) && params.get(k) !== p) keys.push(k);
  });
  return { hasConflict: keys.length > 0, keys };
}
