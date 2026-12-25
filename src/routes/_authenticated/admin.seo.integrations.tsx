import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, PlugZap, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/legacy-client";

interface ProviderStatus {
  configured: boolean;
  missingEnv: string[];
}

interface StatusPayload {
  checkedAt: string;
  providers: Record<string, ProviderStatus>;
}

const PROVIDER_META = [
  {
    key: "googleSearchConsole",
    name: "Google Search Console (OAuth 2.0)",
    desc: "Retrieves real clicks, impressions, CTR, average position, queries, and sitemap sync status. Note: GSC reports aggregated averages, not individual live rankings.",
  },
  {
    key: "bingWebmaster",
    name: "Bing Webmaster Tools",
    desc: "Site verification, sitemap submission, crawl diagnostics, and Bing search performance reporting.",
  },
  {
    key: "indexNow",
    name: "IndexNow Protocol",
    desc: "Notifies participating engines immediately when canonical public URLs are created or updated.",
  },
  {
    key: "serpRankTracker",
    name: "SERP Rank Tracking Provider",
    desc: "Localized Google/Bing mobile & desktop ranking positions (e.g., Pakistan city-level tracking).",
  },
  {
    key: "backlinkProvider",
    name: "Backlink & Authority Provider",
    desc: "Referring domains, new/lost backlinks, anchor text, and competitor backlink gap comparisons.",
  },
  {
    key: "aiVisibility",
    name: "AI Citation / GEO Visibility Monitor",
    desc: "Tracks verified brand mentions and citations across supported AI search platforms.",
  },
] as const;

export const Route = createFileRoute("/_authenticated/admin/seo/integrations")({
  component: AdminSeoIntegrationsPage,
});

function AdminSeoIntegrationsPage() {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(false);

  async function checkStatus() {
    setLoading(true);
    try {
      const { data: sessionRes } = await supabase.auth.getSession();
      const token = sessionRes.session?.access_token;
      if (!token) return;
      const res = await fetch("/api/seo-status", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setStatus((await res.json()) as StatusPayload);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void checkStatus();
  }, []);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Search, Rank &amp; AI Integrations
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            All API credentials stay strictly on the server in environment variables — never stored or exposed in browser code.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void checkStatus()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white/80 px-3 py-2 text-xs font-semibold text-espresso hover:bg-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Check Server Status
        </button>
      </div>

      <div className="rounded-xl border border-espresso/10 bg-white/70 p-4 text-xs text-espresso flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" />
        <p>
          Honest integration policy: no integration reports "Connected" or displays rankings, traffic, or backlink numbers until its real server-side credentials are configured and verified. Placeholder keys are listed in <code className="font-mono font-semibold">.env.example</code>.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PROVIDER_META.map((p) => {
          const info = status?.providers?.[p.key];
          const configured = Boolean(info?.configured);
          return (
            <div key={p.key} className="rounded-2xl border border-espresso/10 bg-white/75 p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-espresso">{p.name}</h2>
                {configured ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 whitespace-nowrap">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
                    <PlugZap className="h-3 w-3" /> Not Connected
                  </span>
                )}
              </div>
              <p className="text-xs text-foreground/70">{p.desc}</p>
              {!configured && info?.missingEnv && info.missingEnv.length > 0 && (
                <div className="rounded-lg bg-sand/50 px-3 py-2 text-[11px] text-espresso">
                  Required server env: <code className="font-mono font-semibold">{info.missingEnv.join(", ")}</code>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
