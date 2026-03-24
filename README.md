# UTM Channel Builder

Production-oriented Next.js app for marketing teams to generate **UTM-tagged URLs** that follow a **strict, config-driven GA4 custom channel mapping**. Import CSV/XLSX or enter a single URL, assign channels (bulk or per row), edit proposed UTMs, validate against documented GA4 rules, and export CSV or Excel.

## Features

- **4-step flow**: Input → Map & channel → Review & edit → Export  
- **Single URL** or **CSV / XLSX** upload with **column mapping** and row preview  
- **18 channels** exactly as specified (Paid Social, Organic Search, Email, etc.)  
- **Centralized rules** in `src/lib/channelRules.ts` (GA4 reference + evaluators)  
- **UTM generation** in `src/lib/utmGenerator.ts` (defaults per channel + social inference)  
- **Validation**: URL checks, missing channel, GA4 rule alignment warnings, existing UTM conflict warnings when not overwriting  
- **Overwrite toggle** for replacing existing `utm_*` query params  
- **Campaign presets** (optional slug prefix) and **campaign slug formatter**  
- **Review table**: inline edits, copy final URL, duplicate/delete rows  
- **Export**: CSV and XLSX with original URL, channel, UTM fields, final URL, validation status, notes  

## Tech stack

- Next.js 15 (App Router), TypeScript, Tailwind CSS 4  
- shadcn-style UI (Radix primitives + `cn` utility)  
- React Hook Form + Zod (single-URL step)  
- PapaParse (CSV), SheetJS `xlsx` (Excel)  
- Zustand (wizard state)  
- Sonner (toasts)  

## Getting started

```bash
cd utm-channel-builder
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm start       # run production server
```

## Project layout

```
src/
  app/                 # App Router, layout, global styles
  components/
    forms/             # Channel select, etc.
    review/            # Review table
    upload/            # (reserved — upload lives in wizard steps)
    wizard/            # Step UI + sticky actions
    ui/                # Button, Card, Input, Table, …
  lib/
    channelRules.ts    # Channel list + GA4 rule config + matchers
    utmGenerator.ts    # Default UTM proposals + social inference
    urlUtils.ts        # Slug helper, append UTMs, conflict detection
    validation.ts      # Row validation + GA4 alignment checks
    fileParsers.ts     # CSV/XLSX parse + column guess + row mapping
    exporters.ts       # CSV/XLSX download helpers
    demoData.ts        # Seed rows for “Load demo data”
  store/
    appStore.ts        # Zustand store for the wizard
  types/
    index.ts           # Shared TypeScript types
public/
  templates/
    utm_template.csv   # Example import template
```

## Maintenance

- **Change channel defaults** (e.g. new `utm_medium` for a channel): edit `generateDefaultUtms` in `src/lib/utmGenerator.ts`.  
- **Change GA4 reference rules** (for validation messaging): edit `GA4_CHANNEL_RULES` in `src/lib/channelRules.ts`.  
- **Add export columns**: adjust `reviewRowsToExportRows` in `src/lib/exporters.ts`.  

## Notes

- **No backend**: all processing runs in the browser; nothing is persisted.  
- **Direct** channel ships with **no default UTMs**; stakeholders can fill fields manually in review.  
- **Templates**: `public/templates/utm_template.csv` and `public/templates/utm_template.xlsx` (same sample rows).  

## License

Private / internal use — adjust as needed for your organization.
