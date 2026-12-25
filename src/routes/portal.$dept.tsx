import { createFileRoute, notFound } from "@tanstack/react-router";
import { getDepartment } from "@/departments/registry";
import { DeptPortal } from "@/departments/shared/DeptPortal";

export const Route = createFileRoute("/portal/$dept")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { s?: string } => typeof s["s"] === "string" ? { s: s["s"] } : {},
  beforeLoad: ({ params }) => { if (!getDepartment(params.dept)) throw notFound(); },
  head: () => ({ meta: [{ title: "Department Portal — AYMO DIGITAL" }, { name: "description", content: "Department team portal." }, { property: "og:title", content: "Department Portal — AYMO DIGITAL" }, { property: "og:description", content: "Department team portal." }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Page,
  notFoundComponent: () => <div className="p-12 text-center">Unknown department.</div>,
});

function Page() {
  const { dept } = Route.useParams();
  const { s } = Route.useSearch();
  const d = getDepartment(dept)!;
  return <DeptPortal dept={d} {...(s ? { section: s } : {})} />;
}
