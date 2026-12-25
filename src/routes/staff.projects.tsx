import { createFileRoute } from "@tanstack/react-router";
import { Building2, ExternalLink, RefreshCw } from "lucide-react";
import { StaffShell, StaffHeading, StaffEmpty } from "@/components/portal/StaffShell";
import { ProjectConnections } from "@/components/portal/ProjectConnections";
import { useAssignedProjects } from "@/lib/use-assigned-projects";

export const Route = createFileRoute("/staff/projects")({
  head: () => ({
    meta: [
      { title: "Projects — AYMO DIGITAL Team Portal" },
      {
        name: "description",
        content: "The client projects you are assigned to, with live progress and deadlines.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <StaffShell module="projects">{(staff) => <Projects staffId={staff.id} />}</StaffShell>
  ),
});

function Projects({ staffId }: { staffId: string }) {
  const { projects, clientCount, loading, needsRlsPatch, reload } = useAssignedProjects(staffId);
  const activeCount = projects.filter((p) => p.status !== "completed").length;

  return (
    <div>
      <StaffHeading
        title="Projects & Clients"
        subtitle={`${activeCount} active of ${projects.length} project${projects.length === 1 ? "" : "s"} · ${clientCount} client${clientCount === 1 ? "" : "s"}`}
        right={
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        }
      />

      {needsRlsPatch && (
        <div className="mb-4 rounded-xl border border-amber-300/70 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          Your assignments are linked below, but full project details are currently blocked by
          database RLS rules. Ask your admin to run{" "}
          <code className="font-mono font-semibold">supabase/fix-staff-projects-rls.sql</code> once
          in Supabase SQL Editor to unlock titles, descriptions, progress, and deadlines.
        </div>
      )}

      {loading ? (
        <StaffEmpty label="Loading projects and clients…" />
      ) : projects.length === 0 ? (
        <StaffEmpty label="You're not assigned to any project yet." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 backdrop-blur-md"
            >
              <div>
                {/* Client Banner — clearly shows WHO the team member is working for */}
                <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-border bg-background/70 px-3 py-2">
                  {p.client?.avatar_url ? (
                    <img
                      src={p.client.avatar_url}
                      alt={p.client.name}
                      width={32}
                      height={32}
                      decoding="async"
                      className="h-8 w-8 shrink-0 rounded-full object-cover border border-border"
                    />
                  ) : (
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Building2 className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-muted-foreground">Client</p>
                    {p.client ? (
                      <p className="truncate text-xs font-bold text-foreground">
                        {p.client.name}
                        {p.client.company ? ` · ${p.client.company}` : ""}
                        {p.client.am_id ? ` · ${p.client.am_id}` : ""}
                      </p>
                    ) : (
                      <p className="truncate text-xs font-semibold text-muted-foreground">
                        Internal / No client linked
                      </p>
                    )}
                  </div>
                </div>

                {/* Project Title & Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold text-foreground">{p.title}</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[p.service, p.role_on_project ? `Role: ${p.role_on_project}` : null]
                        .filter(Boolean)
                        .join(" · ") || "Assigned project"}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold capitalize text-primary">
                    {p.status.replace("_", " ")}
                  </span>
                </div>

                {p.summary && (
                  <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{p.summary}</p>
                )}

                {!p.projectDetailsRestricted && (
                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                      <span>Progress</span>
                      <span>{p.progress}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                      />
                    </div>
                  </div>
                )}

                {(p.repo_url || p.staging_url || p.live_url) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(
                      [
                        ["Repo", p.repo_url],
                        ["Staging", p.staging_url],
                        ["Live", p.live_url],
                      ] as const
                    ).map(
                      ([label, url]) =>
                        url && (
                          <a
                            key={label}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background/70 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                          >
                            {label} <ExternalLink className="h-3 w-3" />
                          </a>
                        ),
                    )}
                  </div>
                )}
              </div>

              <div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {p.start_date ? `Started ${new Date(p.start_date).toLocaleDateString()}` : ""}
                  {p.start_date && p.due_date ? " · " : ""}
                  {p.due_date ? `Due ${new Date(p.due_date).toLocaleDateString()}` : ""}
                  {!p.start_date && !p.due_date && !p.projectDetailsRestricted
                    ? "No deadline set"
                    : ""}
                </p>
                <ProjectConnections projectId={p.id} showClient={false} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
