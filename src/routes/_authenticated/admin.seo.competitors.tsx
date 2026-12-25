import { createFileRoute } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";
import { AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/seo/competitors")({
  component: () => (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-50/70 p-4 text-xs text-amber-900">
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <p>
          Automated competitor traffic, keyword gap, and authority benchmarking require a verified SERP/SEO data provider in{" "}
          <strong>Integrations</strong>. No estimated or fabricated competitor metrics are generated here.
        </p>
      </div>
      <CrudTable
        table="competitors"
        title="Competitor Tracker"
        orderBy={{ column: "created_at", ascending: false }}
        fields={[
          {
            name: "name",
            label: "Competitor name",
            type: "text",
            required: true,
            placeholder: "e.g. Example Digital Agency",
          },
          {
            name: "domain",
            label: "Domain",
            type: "text",
            required: true,
            placeholder: "example.com",
            help: "Canonical domain without protocol or trailing slash.",
          },
          {
            name: "market",
            label: "Target market",
            type: "text",
            placeholder: "Pakistan / UK / International",
          },
          {
            name: "data_provider",
            label: "Data provider (optional)",
            type: "text",
            placeholder: "Manual research / GSC / Provider name",
          },
          {
            name: "notes",
            label: "Research notes & strengths",
            type: "textarea",
            help: "Record verified observations (positioning, content depth, service pages).",
          },
        ]}
        listColumns={[
          { key: "name", label: "Competitor" },
          { key: "domain", label: "Domain" },
          { key: "market", label: "Market" },
          { key: "data_provider", label: "Source" },
        ]}
      />
    </div>
  ),
});
