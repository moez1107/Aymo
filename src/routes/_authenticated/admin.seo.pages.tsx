import { createFileRoute } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";

export const Route = createFileRoute("/_authenticated/admin/seo/pages")({
  component: () => (
    <CrudTable
      table="page_seo"
      title="On-Page SEO Metadata"
      orderBy={{ column: "path", ascending: true }}
      fields={[
        {
          section: "Page & Indexing",
          name: "path",
          label: "Page path",
          type: "text",
          required: true,
          placeholder: "/, /about, /services…",
          help: "Exact route path starting with /.",
        },
        { name: "label", label: "Internal label", type: "text", required: true, placeholder: "Home / About / …" },
        {
          name: "meta_title",
          label: "SEO Title",
          type: "text",
          help: "Aim for 45–60 characters for optimal SERP display.",
        },
        {
          name: "meta_description",
          label: "Meta description",
          type: "textarea",
          help: "Aim for 120–160 characters summarizing user value.",
        },
        {
          name: "canonical_url",
          label: "Canonical URL (HTTPS)",
          type: "text",
          placeholder: "https://aymo.digital/page",
          help: "Use full https:// URL. Leave blank to auto-derive canonical.",
        },
        { name: "noindex", label: "Hide from search engines (noindex)", type: "boolean" },
        { section: "Social Sharing (OpenGraph / X)", name: "og_title", label: "Share title", type: "text" },
        { name: "og_description", label: "Share description", type: "textarea" },
        { name: "og_image", label: "Share image (1200×630)", type: "image" },
      ]}
      listColumns={[
        { key: "label", label: "Page" },
        { key: "path", label: "Path" },
        { key: "meta_title", label: "SEO title" },
        { key: "noindex", label: "Robots", render: (r) => (r["noindex"] ? "noindex" : "index") },
      ]}
    />
  ),
});
