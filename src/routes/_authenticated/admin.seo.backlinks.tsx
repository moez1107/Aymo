import { createFileRoute } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";
import { AlertCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/seo/backlinks")({
  component: () => (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-50/70 p-4 text-xs text-amber-900">
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <p>
          Track verified backlinks, press mentions, and business citations here. Domain authority scores and automated link crawls require connecting an external provider in{" "}
          <strong>Integrations</strong>—no synthetic DA/DR numbers are shown.
        </p>
      </div>
      <CrudTable
        table="backlinks"
        title="Backlinks & Citations"
        orderBy={{ column: "first_seen_at", ascending: false }}
        fields={[
          {
            name: "referring_domain",
            label: "Referring domain",
            type: "text",
            required: true,
            placeholder: "directory.example.com",
          },
          {
            name: "source_url",
            label: "Source URL",
            type: "text",
            required: true,
            placeholder: "https://directory.example.com/aymo",
          },
          {
            name: "target_url",
            label: "Target AYMO URL",
            type: "text",
            required: true,
            placeholder: "https://aymo.digital/",
          },
          {
            name: "anchor_text",
            label: "Anchor text",
            type: "text",
            placeholder: "AYMO",
          },
          {
            name: "rel_type",
            label: "Link relation",
            type: "select",
            options: ["dofollow", "nofollow", "sponsored", "ugc"],
          },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: ["active", "pending", "lost"],
          },
          {
            name: "data_provider",
            label: "Verification source",
            type: "text",
            placeholder: "Manual check / Google Search Console",
          },
        ]}
        listColumns={[
          { key: "referring_domain", label: "Domain" },
          { key: "anchor_text", label: "Anchor" },
          { key: "rel_type", label: "Rel" },
          { key: "status", label: "Status" },
        ]}
      />
    </div>
  ),
});
