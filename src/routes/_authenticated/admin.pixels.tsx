import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  ExternalLink,
  Loader2,
  Radar,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { useAdminSecurity } from "@/components/admin/AdminSecurityProvider";
import {
  PLATFORM_PIXEL_CATALOG,
  type PlatformPixelDef,
} from "@/lib/integrations-catalog";
import { extractCleanPixelValue, validatePixelValue } from "@/lib/pixels-engine";

export const Route = createFileRoute("/_authenticated/admin/pixels")({
  head: () => ({
    meta: [
      { title: "All-Platforms Pixels & Verification — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPixelsHub,
});

interface PixelDbRow {
  id: string;
  provider: string;
  label: string | null;
  pixel_id: string | null;
  verification_code: string | null;
  head_code: string | null;
  body_code: string | null;
  enabled: boolean;
  sort_order: number;
}

interface LiveCheckResult {
  provider: string;
  value: string;
  liveInHtml: boolean;
  detail: string;
}

const GROUPS: PlatformPixelDef["group"][] = [
  "Google",
  "Social Ads",
  "Search Verification",
  "Analytics & Heatmaps",
];

function AdminPixelsHub() {
  const router = useRouter();
  const { requestStepUp } = useAdminSecurity();
  const [rows, setRows] = useState<PixelDbRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [enabledDrafts, setEnabledDrafts] = useState<Record<string, boolean>>({});
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  // Live SSR HTML verification state
  const [verifyingLive, setVerifyingLive] = useState(false);
  const [liveResults, setLiveResults] = useState<Record<string, LiveCheckResult>>({});
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);
  const [lastCheckedUrl, setLastCheckedUrl] = useState<string | null>(null);

  // Custom head/body snippet
  const [customHead, setCustomHead] = useState("");
  const [customBody, setCustomBody] = useState("");
  const [customEnabled, setCustomEnabled] = useState(true);
  const [customId, setCustomId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("tracking_pixels")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) {
        toast.error(error.message);
        return;
      }
      const list = (data ?? []) as PixelDbRow[];
      setRows(list);

      const nextDrafts: Record<string, string> = {};
      const nextEnabled: Record<string, boolean> = {};
      for (const def of PLATFORM_PIXEL_CATALOG) {
        const match = list.find((r) => r.provider === def.provider);
        nextDrafts[def.provider] =
          def.mode === "verification_code"
            ? (match?.verification_code ?? match?.pixel_id ?? "")
            : (match?.pixel_id ?? "");
        nextEnabled[def.provider] = match ? Boolean(match.enabled) : true;
      }
      setDrafts(nextDrafts);
      setEnabledDrafts(nextEnabled);

      const customRow = list.find((r) => r.provider === "custom");
      setCustomId(customRow?.id ?? null);
      setCustomHead(customRow?.head_code ?? "");
      setCustomBody(customRow?.body_code ?? "");
      setCustomEnabled(customRow ? Boolean(customRow.enabled) : true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rowByProvider = useMemo(() => {
    const map = new Map<string, PixelDbRow>();
    for (const r of rows) {
      if (!map.has(r.provider)) map.set(r.provider, r);
    }
    return map;
  }, [rows]);

  const verifyLiveHtml = useCallback(async (silent = false) => {
    setVerifyingLive(true);
    try {
      const resp = await adminAuthedFetch("/api/admin-pixels/verify", { method: "POST" });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        checkedUrl?: string;
        verifiedAt?: string;
        results?: Record<string, LiveCheckResult>;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        if (!silent) toast.error(json.error || "Could not verify live HTML.");
        return;
      }
      setLiveResults(json.results ?? {});
      setLastVerifiedAt(json.verifiedAt ?? new Date().toISOString());
      setLastCheckedUrl(json.checkedUrl ?? null);
      const allResults = Object.values(json.results ?? {});
      const passedCount = allResults.filter((r) => r.liveInHtml).length;
      if (!silent) {
        if (allResults.length === 0) {
          toast.info("No active pixels saved yet.");
        } else if (passedCount === allResults.length) {
          toast.success(`All ${passedCount}/${allResults.length} tags verified LIVE in SSR HTML!`);
        } else {
          toast.warning(`${passedCount}/${allResults.length} tags detected live in HTML.`);
        }
      }
    } catch {
      if (!silent) toast.error("Network error while verifying live HTML.");
    } finally {
      setVerifyingLive(false);
    }
  }, []);

  const changedDefs = useMemo(() => {
    return PLATFORM_PIXEL_CATALOG.filter((def) => {
      const existing = rowByProvider.get(def.provider);
      const rawDraft = (drafts[def.provider] ?? "").trim();
      const cleanDraft = rawDraft ? extractCleanPixelValue(def.provider, rawDraft) : "";
      const savedVal =
        def.mode === "verification_code"
          ? (existing?.verification_code ?? existing?.pixel_id ?? "")
          : (existing?.pixel_id ?? "");
      const savedEnabled = existing ? Boolean(existing.enabled) : true;
      const draftEnabled = enabledDrafts[def.provider] ?? true;

      if (!existing) return cleanDraft.length > 0;
      return cleanDraft !== savedVal || draftEnabled !== savedEnabled;
    });
  }, [drafts, enabledDrafts, rowByProvider]);

  const handleInputChange = (def: PlatformPixelDef, rawValue: string) => {
    // Auto-extract clean ID/token if the user pastes a full <meta> or <script> snippet
    const shouldAutoExtract = rawValue.includes("<") || rawValue.includes("fbq(") || rawValue.includes("ttq.load") || rawValue.includes("pintrk(") || rawValue.includes("twq(") || rawValue.includes("googletagmanager.com");
    const nextValue = shouldAutoExtract ? extractCleanPixelValue(def.provider, rawValue) : rawValue;
    setDrafts((prev) => ({ ...prev, [def.provider]: nextValue }));
    if (shouldAutoExtract && nextValue && nextValue !== rawValue.trim()) {
      toast.success(`Auto-extracted ${def.label} value: ${nextValue}`);
    }
  };

  const upsertProviderRow = async (def: PlatformPixelDef, cleanValue: string, sortOrder: number) => {
    const existing = rowByProvider.get(def.provider);
    const isEnabled = enabledDrafts[def.provider] ?? true;
    const payload = {
      provider: def.provider,
      label: def.label,
      pixel_id: def.mode === "pixel_id" ? cleanValue : null,
      verification_code: def.mode === "verification_code" ? cleanValue : null,
      enabled: isEnabled,
      sort_order: existing?.sort_order ?? sortOrder,
    };
    return existing
      ? supabase.from("tracking_pixels").update(payload).eq("id", existing.id)
      : supabase.from("tracking_pixels").insert(payload);
  };

  const savePlatform = async (def: PlatformPixelDef, sortOrder: number) => {
    const rawValue = (drafts[def.provider] ?? "").trim();
    const cleanValue = extractCleanPixelValue(def.provider, rawValue);
    if (!cleanValue) {
      toast.error(`Paste your ${def.label} ID or full tag first.`);
      return;
    }
    const validationErr = validatePixelValue(def.provider, cleanValue);
    if (validationErr) {
      toast.error(`${def.label}: ${validationErr}`);
      return;
    }
    setDrafts((prev) => ({ ...prev, [def.provider]: cleanValue }));

    const stepUpToken = await requestStepUp({
      action: "tracking_pixels",
      title: `Save ${def.label}`,
      description:
        "Tracking pixels run live in your public <head>. Verify once to push this tag live immediately.",
    });
    if (!stepUpToken) return;

    setBusyProvider(def.provider);
    try {
      const res = await upsertProviderRow(def, cleanValue, sortOrder);
      if (res.error) {
        toast.error(res.error.message);
        return;
      }
      await load();
      await router.invalidate();
      const isEnabled = enabledDrafts[def.provider] ?? true;
      toast.success(
        `${def.label} saved & ${isEnabled ? "LIVE in SSR <head> — checking now..." : "paused."}`,
      );
      if (isEnabled) {
        void verifyLiveHtml(false);
      }
    } finally {
      setBusyProvider(null);
    }
  };

  const saveAllChanges = async () => {
    if (changedDefs.length === 0) {
      toast.info("No changes to save.");
      return;
    }

    const prepared: { def: PlatformPixelDef; cleanValue: string; sortOrder: number }[] = [];
    for (const def of changedDefs) {
      const cleanValue = extractCleanPixelValue(def.provider, drafts[def.provider] ?? "");
      if (!cleanValue) {
        toast.error(`Paste a valid value for ${def.label} (or use Remove).`);
        return;
      }
      const err = validatePixelValue(def.provider, cleanValue);
      if (err) {
        toast.error(`${def.label}: ${err}`);
        return;
      }
      prepared.push({ def, cleanValue, sortOrder: PLATFORM_PIXEL_CATALOG.indexOf(def) + 1 });
    }

    const stepUpToken = await requestStepUp({
      action: "tracking_pixels",
      title: `Save ${prepared.length} Tracking Tags Live`,
      description:
        "One verification saves all modified Google, Meta, verification, and analytics tags straight into SSR <head>.",
    });
    if (!stepUpToken) return;

    setBulkSaving(true);
    try {
      const results = await Promise.all(
        prepared.map(({ def, cleanValue, sortOrder }) => upsertProviderRow(def, cleanValue, sortOrder)),
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) {
        toast.error(failed.error.message);
        return;
      }
      await load();
      await router.invalidate();
      toast.success(`${prepared.length} tags saved & LIVE instantly! Running live verification...`);
      void verifyLiveHtml(false);
    } finally {
      setBulkSaving(false);
    }
  };

  const removePlatform = async (def: PlatformPixelDef) => {
    const existing = rowByProvider.get(def.provider);
    if (!existing) return;
    const ok = await confirmAction({
      title: `Remove ${def.label}?`,
      description: "This stops rendering this tag in your public HTML immediately.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!ok) return;

    const stepUpToken = await requestStepUp({
      action: "tracking_pixels",
      title: `Remove ${def.label}`,
      description: "Verify to remove this tracking tag from your live website.",
    });
    if (!stepUpToken) return;

    setBusyProvider(def.provider);
    try {
      const { error } = await supabase.from("tracking_pixels").delete().eq("id", existing.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`${def.label} removed.`);
      setLiveResults((prev) => {
        const next = { ...prev };
        delete next[def.provider];
        return next;
      });
      await load();
      await router.invalidate();
    } finally {
      setBusyProvider(null);
    }
  };

  const saveCustomSnippet = async () => {
    const stepUpToken = await requestStepUp({
      action: "tracking_pixels",
      title: "Save Custom Head / Body Code",
      description: "Custom HTML snippets are sanitized before mounting globally.",
    });
    if (!stepUpToken) return;

    setBusyProvider("custom");
    try {
      const payload = {
        provider: "custom",
        label: "Custom Global Scripts",
        head_code: customHead.trim() || null,
        body_code: customBody.trim() || null,
        enabled: customEnabled,
        sort_order: 99,
      };
      const res = customId
        ? await supabase.from("tracking_pixels").update(payload).eq("id", customId)
        : await supabase.from("tracking_pixels").insert(payload);
      if (res.error) {
        toast.error(res.error.message);
        return;
      }
      toast.success("Custom scripts saved & live!");
      await load();
      await router.invalidate();
    } finally {
      setBusyProvider(null);
    }
  };

  const liveCount = PLATFORM_PIXEL_CATALOG.filter((d) => {
    const r = rowByProvider.get(d.provider);
    return Boolean(r?.enabled && (r.pixel_id || r.verification_code));
  }).length;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-espresso/50">
            <Radar className="size-3.5" />
            <span>Dynamic SSR Tracking & Verification</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            All-Platforms Pixels & Webmaster Tags
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-espresso/65">
            Paste just the ID — or even the full <code className="rounded bg-espresso/5 px-1 py-0.5 text-[11px]">&lt;meta&gt;</code> / <code className="rounded bg-espresso/5 px-1 py-0.5 text-[11px]">&lt;script&gt;</code> snippet — we auto-extract it, render it directly in your live SSR <code className="rounded bg-espresso/5 px-1 py-0.5 text-[11px]">&lt;head&gt;</code> within seconds, and verify it in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border border-emerald-200 bg-emerald-50/85 px-3 py-2 text-xs font-semibold text-emerald-800">
            {liveCount} / {PLATFORM_PIXEL_CATALOG.length} Live
          </span>
          {changedDefs.length > 0 && (
            <button
              type="button"
              onClick={() => void saveAllChanges()}
              disabled={bulkSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              {bulkSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              Save All Changes ({changedDefs.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => void verifyLiveHtml(false)}
            disabled={verifyingLive || loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/20 bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
          >
            {verifyingLive ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="size-3.5" />
            )}
            Test Live HTML
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/15 bg-white/80 px-3.5 py-2 text-xs font-semibold text-espresso hover:bg-white disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {lastVerifiedAt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
          <span className="font-medium">
            Last live SSR check: <strong>{lastCheckedUrl || "/"}</strong> ·{" "}
            {new Date(lastVerifiedAt).toLocaleTimeString()}
          </span>
          <span className="text-emerald-800/80">
            Zero redeploy required — saved tags inject dynamically into every public page request.
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid place-items-center rounded-2xl border border-espresso/10 bg-white/60 p-12">
          <Loader2 className="size-5 animate-spin text-cocoa" />
        </div>
      ) : (
        GROUPS.map((group) => {
          const items = PLATFORM_PIXEL_CATALOG.filter((p) => p.group === group);
          return (
            <section key={group} className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso/60">
                {group}
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((def, idx) => {
                  const existing = rowByProvider.get(def.provider);
                  const isLive = Boolean(existing?.enabled && (existing.pixel_id || existing.verification_code));
                  const check = liveResults[def.provider];
                  const isDirty = changedDefs.some((c) => c.provider === def.provider);
                  return (
                    <div
                      key={def.provider}
                      className={`rounded-2xl border p-4 backdrop-blur-xl transition ${
                        isDirty
                          ? "border-indigo-300/80 bg-white shadow-sm"
                          : isLive
                            ? "border-emerald-300/70 bg-white/90 shadow-sm"
                            : "border-espresso/10 bg-white/65"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-espresso">{def.label}</h3>
                            {isDirty ? (
                              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                                Unsaved
                              </span>
                            ) : isLive ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                <CheckCircle2 className="size-3" /> Live
                              </span>
                            ) : existing ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Paused
                              </span>
                            ) : (
                              <span className="rounded-full bg-espresso/10 px-2 py-0.5 text-[10px] font-semibold text-espresso/55">
                                Not added
                              </span>
                            )}
                            {check && !isDirty && (
                              check.liveInHtml ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  <ShieldCheck className="size-3" /> Verified in HTML
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                  <AlertTriangle className="size-3" /> Not in HTML
                                </span>
                              )
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-espresso/60">
                            {def.help}{" "}
                            <a
                              href={def.docsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 font-semibold text-espresso/80 underline-offset-2 hover:underline"
                            >
                              Open <ExternalLink className="size-2.5" />
                            </a>
                          </p>
                        </div>

                        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-medium text-espresso/75">
                          <input
                            type="checkbox"
                            checked={enabledDrafts[def.provider] ?? true}
                            onChange={(e) =>
                              setEnabledDrafts((prev) => ({
                                ...prev,
                                [def.provider]: e.target.checked,
                              }))
                            }
                            className="size-3.5 accent-espresso"
                          />
                          Live
                        </label>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={drafts[def.provider] ?? ""}
                          onChange={(e) => handleInputChange(def, e.target.value)}
                          placeholder={`${def.placeholder} (or paste full tag)`}
                          className="min-w-0 flex-1 rounded-xl border border-espresso/15 bg-white px-3 py-2 font-mono text-xs text-espresso outline-none focus:border-espresso/45"
                        />
                        <button
                          type="button"
                          onClick={() => void savePlatform(def, PLATFORM_PIXEL_CATALOG.indexOf(def) + 1 || idx + 1)}
                          disabled={busyProvider === def.provider || bulkSaving}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
                        >
                          {busyProvider === def.provider ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Save className="size-3.5" />
                          )}
                          Save
                        </button>
                        {existing && (
                          <button
                            type="button"
                            onClick={() => void removePlatform(def)}
                            disabled={busyProvider === def.provider || bulkSaving}
                            aria-label={`Remove ${def.label}`}
                            className="grid size-9 shrink-0 place-items-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </div>

                      {check && !isDirty && (
                        <p className="mt-2 font-mono text-[10px] leading-relaxed text-espresso/65">
                          {check.detail}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* Custom Head / Body Scripts */}
      <section className="rounded-2xl border border-espresso/10 bg-white/75 p-5 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 border-b border-espresso/10 pb-3">
          <div className="flex items-center gap-2">
            <Code2 className="size-4 text-espresso/65" />
            <div>
              <h2 className="text-sm font-semibold text-espresso">Custom Global &lt;head&gt; / &lt;body&gt; Code</h2>
              <p className="text-[11px] text-espresso/60">
                Optional extra meta tags or scripts (automatically sanitized before mounting).
              </p>
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-espresso/75">
            <input
              type="checkbox"
              checked={customEnabled}
              onChange={(e) => setCustomEnabled(e.target.checked)}
              className="size-4 accent-espresso"
            />
            Enabled
          </label>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso/80">
              Custom &lt;head&gt; snippet
            </label>
            <textarea
              rows={4}
              value={customHead}
              onChange={(e) => setCustomHead(e.target.value)}
              placeholder='<meta name="..." content="..." />'
              className="w-full rounded-xl border border-espresso/15 bg-white p-3 font-mono text-xs text-espresso outline-none focus:border-espresso/45"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso/80">
              Custom &lt;body&gt; snippet
            </label>
            <textarea
              rows={4}
              value={customBody}
              onChange={(e) => setCustomBody(e.target.value)}
              placeholder="<!-- noscript or chat widget snippet -->"
              className="w-full rounded-xl border border-espresso/15 bg-white p-3 font-mono text-xs text-espresso outline-none focus:border-espresso/45"
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => void saveCustomSnippet()}
            disabled={busyProvider === "custom"}
            className="inline-flex items-center gap-1.5 rounded-xl bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa disabled:opacity-50"
          >
            {busyProvider === "custom" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Save Custom Code
          </button>
        </div>
      </section>
    </div>
  );
}
