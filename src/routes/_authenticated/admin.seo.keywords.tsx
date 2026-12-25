import { createFileRoute, Link } from "@tanstack/react-router";
import { PlugZap } from "lucide-react";
import { CrudTable } from "@/components/admin/CrudTable";

export const Route = createFileRoute("/_authenticated/admin/seo/keywords")({
  component: AdminSeoKeywordsPage,
});

function AdminSeoKeywordsPage() {
  return (
    <div className="space-y-5 pb-10">
      <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-amber-900">
          <PlugZap className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Rank Tracking Data Source Not Connected.</strong> Keyword targets saved below are real database records, but live Google/Bing positions, search volume, and CPC stay blank until an authorized rank-tracking provider (<code className="font-mono">SERP_PROVIDER_API_KEY</code>) is configured. Search Console average position is never shown as an exact live rank.
          </div>
        </div>
        <Link
          to="/admin/seo/integrations"
          className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
        >
          Setup Provider
        </Link>
      </div>

      <CrudTable
        table="seo_keywords"
        title="Keyword Research & Target Mapping"
        orderBy={{ column: "created_at", ascending: false }}
        fields={[
          { section: "Keyword Target", name: "keyword", label: "Keyword", type: "text", required: true, placeholder: "technical seo agency pakistan" },
          { name: "target_url", label: "Target URL", type: "text", placeholder: "/services/seo" },
          { name: "country", label: "Country", type: "text", placeholder: "PK" },
          { name: "device", label: "Device", type: "select", options: ["mobile", "desktop"] },
          { name: "search_volume", label: "Search volume (provider only)", type: "number" },
          { name: "difficulty", label: "Keyword difficulty (0–100)", type: "number" },
          { name: "current_position", label: "Measured position (leave blank if unconnected)", type: "number" },
        ]}
        listColumns={[
          { key: "keyword", label: "Keyword" },
          { key: "target_url", label: "Target URL" },
          { key: "country", label: "Market" },
          {
            key: "current_position",
            label: "Position",
            render: (r) => (r["current_position"] ? `#${String(r["current_position"])}` : "Not connected"),
          },
        ]}
      />
    </div>
  );
}
