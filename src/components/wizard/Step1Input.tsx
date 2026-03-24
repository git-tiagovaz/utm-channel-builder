"use client";

import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Upload, Link2, Sparkles, Download } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/store/appStore";
import { parseCsvText, parseXlsxArrayBuffer } from "@/lib/fileParsers";
import { DEMO_PARSED_ROWS } from "@/lib/demoData";
import type { ParsedRow } from "@/types";

const singleSchema = z.object({
  url: z.string().min(1, "URL is required").url("Enter a valid http(s) URL"),
  campaign_name: z.string().optional(),
  source: z.string().optional(),
  medium: z.string().optional(),
  content: z.string().optional(),
  term: z.string().optional(),
  notes: z.string().optional(),
});

type SingleForm = z.infer<typeof singleSchema>;

function newRowId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `row_${Math.random().toString(36).slice(2)}`;
}

export function Step1Input({
  onAdvance,
  bindContinue,
}: {
  onAdvance: () => void;
  bindContinue: (handler: () => void) => void;
}) {
  const setInputMode = useAppStore((s) => s.setInputMode);
  const setOverwriteUtms = useAppStore((s) => s.setOverwriteUtms);
  const setCampaignPreset = useAppStore((s) => s.setCampaignPreset);
  const setSingleParsedRows = useAppStore((s) => s.setSingleParsedRows);
  const setFileUpload = useAppStore((s) => s.setFileUpload);
  const overwriteUtms = useAppStore((s) => s.overwriteUtms);
  const campaignPreset = useAppStore((s) => s.campaignPreset);

  const [tab, setTab] = useState<"single" | "file">("single");
  const [dragOver, setDragOver] = useState(false);

  const form = useForm<SingleForm>({
    resolver: zodResolver(singleSchema),
    defaultValues: {
      url: "",
      campaign_name: "",
      source: "",
      medium: "",
      content: "",
      term: "",
      notes: "",
    },
  });

  const onSubmitSingle = form.handleSubmit((values) => {
    setInputMode("single");
    const row: ParsedRow = {
      id: newRowId(),
      originalUrl: values.url.trim(),
      meta: {
        campaign_name: values.campaign_name?.trim() || undefined,
        source: values.source?.trim() || undefined,
        medium: values.medium?.trim() || undefined,
        content: values.content?.trim() || undefined,
        term: values.term?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
      },
    };
    setSingleParsedRows([row]);
    toast.success("URL captured. Continue to map channels.");
    onAdvance();
  });

  const ingestFile = useCallback(
    async (file: File) => {
      const name = file.name.toLowerCase();
      try {
        if (name.endsWith(".csv")) {
          const text = await file.text();
          const { headers, records } = parseCsvText(text);
          if (!headers.length || !records.length) {
            toast.error("No rows found in CSV.");
            return;
          }
          setFileUpload(headers, records);
          setInputMode("file");
          toast.success(`Loaded ${records.length} row(s) from CSV.`);
          onAdvance();
          return;
        }
        if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
          const buf = await file.arrayBuffer();
          const { headers, records } = parseXlsxArrayBuffer(buf);
          if (!headers.length || !records.length) {
            toast.error("No rows found in spreadsheet.");
            return;
          }
          setFileUpload(headers, records);
          setInputMode("file");
          toast.success(`Loaded ${records.length} row(s) from Excel.`);
          onAdvance();
          return;
        }
        toast.error("Please upload a .csv or .xlsx file.");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not parse file.");
      }
    },
    [onAdvance, setFileUpload, setInputMode],
  );

  const loadDemo = () => {
    setInputMode("single");
    const rows: ParsedRow[] = DEMO_PARSED_ROWS.map((r) => ({
      ...r,
      id: newRowId(),
    }));
    setSingleParsedRows(rows);
    toast.message("Demo data loaded", { description: "Two sample URLs — assign channels in the next step." });
    onAdvance();
  };

  bindContinue(() => {
    if (tab === "single") {
      void onSubmitSingle();
      return;
    }
    const st = useAppStore.getState();
    if (st.inputMode === "file" && st.rawRecords.length > 0) {
      onAdvance();
      return;
    }
    toast.error("Upload a CSV or XLSX file to continue.");
  });

  return (
    <div className="space-y-8">
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">Campaign input</CardTitle>
          <CardDescription>
            Paste a single destination URL or upload a spreadsheet. UTMs are generated from your channel rules — no
            database required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <Checkbox
                id="overwrite"
                checked={overwriteUtms}
                onCheckedChange={(c) => setOverwriteUtms(c === true)}
              />
              <Label htmlFor="overwrite" className="cursor-pointer text-sm font-normal">
                Overwrite existing UTM parameters on URLs
              </Label>
            </div>
            <div className="flex min-w-[200px] flex-1 flex-col gap-1.5 sm:max-w-xs">
              <Label>Campaign naming preset (optional)</Label>
              <Select value={campaignPreset || "__none__"} onValueChange={(v) => setCampaignPreset(v === "__none__" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  <SelectItem value="brand">brand</SelectItem>
                  <SelectItem value="promo">promo</SelectItem>
                  <SelectItem value="retention">retention</SelectItem>
                  <SelectItem value="product_launch">product_launch</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTab(v as "single" | "file");
              setInputMode(v === "file" ? "file" : "single");
            }}
          >
            <TabsList>
              <TabsTrigger value="single" className="gap-2">
                <Link2 className="h-4 w-4" />
                Single URL
              </TabsTrigger>
              <TabsTrigger value="file" className="gap-2">
                <Upload className="h-4 w-4" />
                CSV / XLSX
              </TabsTrigger>
            </TabsList>

            <TabsContent value="single" className="space-y-4">
              <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmitSingle} noValidate>
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="url">Destination URL *</Label>
                  <Input id="url" placeholder="https://www.example.com/page" {...form.register("url")} />
                  {form.formState.errors.url && (
                    <p className="text-sm text-destructive">{form.formState.errors.url.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="campaign_name">Campaign name</Label>
                  <Input id="campaign_name" placeholder="Spring Sale" {...form.register("campaign_name")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="source">Source hint (optional)</Label>
                  <Input id="source" placeholder="facebook, partner_name…" {...form.register("source")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="medium">Medium hint (optional)</Label>
                  <Input id="medium" {...form.register("medium")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content">Content (utm_content)</Label>
                  <Input id="content" {...form.register("content")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="term">Term (utm_term)</Label>
                  <Input id="term" {...form.register("term")} />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input id="notes" {...form.register("notes")} />
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <Button type="submit">Continue</Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="file" className="space-y-4">
              <div
                className={`flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  dragOver ? "border-primary bg-accent/30" : "border-border bg-muted/30"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files[0];
                  if (f) void ingestFile(f);
                }}
                onClick={() => document.getElementById("file-input")?.click()}
                role="presentation"
              >
                <Upload className="mb-3 h-10 w-10 text-muted-foreground" />
                <p className="text-sm font-medium">Drag & drop CSV or XLSX here</p>
                <p className="mt-1 text-xs text-muted-foreground">or click to browse · first sheet is used for Excel</p>
                <input
                  id="file-input"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void ingestFile(f);
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href="/templates/utm_template.csv" download>
                    <Download className="h-4 w-4" />
                    CSV template
                  </a>
                </Button>
                <Button type="button" variant="outline" size="sm" asChild>
                  <a href="/templates/utm_template.xlsx" download>
                    <Download className="h-4 w-4" />
                    XLSX template
                  </a>
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={loadDemo}>
                  <Sparkles className="h-4 w-4" />
                  Load demo data
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

