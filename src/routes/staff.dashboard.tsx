import { createFileRoute, Link } from "@tanstack/react-router";
import { StaffShell, StaffHeading } from "@/components/portal/StaffShell";
import { useStaffRows } from "@/lib/use-staff";
import { useAssignedProjects } from "@/lib/use-assigned-projects";
import {
  Briefcase,
  Building2,
  ListChecks,
  MessagesSquare,
  Bell,
  FileText,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/staff/dashboard")({
  head: () => ({
    meta: [
      { title: "Team Overview — AYMO DIGITAL Team Portal" },
      { name: "description", content: "Your assigned projects, clients, tasks, messages and updates at a glance." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <StaffShell module="dashboard">
      {(staff) => <Overview staffId={staff.id} name={staff.name} />}
    </StaffShell>
  ),
});

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof ListChecks;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 backdrop-blur-md">
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-black text-foreground tabular-nums">{value}</p>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Overview({ staffId, name }: { staffId: string; name: string }) {
  const { projects, clientCount, loading: projectsLoading, needsRlsPatch } =
    useAssignedProjects(staffId);
  const { rows: tasks } = useStaffRows<{
    id: string;
    title: string;
    status: string;
    priority: string;
    due_date: string | null;
    project_id?: string | null;
  }>("staff_tasks", staffId, { orderBy: "created_at" });
  const { rows: messages } = useStaffRows<{
    id: string;
    subject: string;
    is_read: boolean;
    created_at: string;
  }>("staff_messages", staffId, { orderBy: "created_at" });
  const { rows: notifications } = useStaffRows<{
    id: string;
    title: string;
    body: string | null;
    is_read: boolean;
    created_at: string;
  }>("staff_notifications", staffId, { orderBy: "created_at" });
  const { rows: docs } = useStaffRows<{ id: string; name: string }>("staff_documents", staffId, {
    orderBy: "created_at",
  });

  const open = tasks.filter((t) => t.status !== "done");
  const unread = messages.filter((m) => !m.is_read).length;
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <StaffHeading
        title={`Welcome back, ${name.split(" ")[0]}`}
        subtitle="Here are your assigned clients, active projects, tasks, and updates."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Briefcase}
          label="Assigned projects"
          value={projectsLoading ? "—" : String(projects.length)}
          hint={`${clientCount} client${clientCount === 1 ? "" : "s"}`}
        />
        <Stat
          icon={ListChecks}
          label="Open tasks"
          value={String(open.length)}
          hint={`${tasks.length} total`}
        />
        <Stat
          icon={MessagesSquare}
          label="Unread messages"
          value={String(unread)}
          hint={`${messages.length} total`}
        />
        <Stat
          icon={Bell}
          label="Notifications"
          value={String(notifications.filter((n) => !n.is_read).length)}
          hint={`${docs.length} shared resources`}
        />
      </div>

      {/* Assigned Projects & Clients — immediately visible on Overview */}
      <div className="rounded-2xl border border-border bg-card p-5 backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              My Assigned Projects & Clients
            </h2>
            <p className="text-xs text-muted-foreground">
              Active client accounts and projects assigned to you by the admin.
            </p>
          </div>
          <Link
            to="/staff/projects"
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {needsRlsPatch && (
          <div className="mb-4 rounded-xl border border-amber-300/70 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
            Full project details are hidden by database permissions. Ask your admin to run{" "}
            <code className="font-mono font-semibold">supabase/fix-staff-projects-rls.sql</code> in
            Supabase SQL Editor.
          </div>
        )}

        {projectsLoading ? (
          <p className="text-sm text-muted-foreground">Loading assigned projects…</p>
        ) : projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No projects assigned to you yet. When the admin assigns a client project, it will appear
            here automatically.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {projects.slice(0, 6).map((p) => (
              <Link
                key={p.id}
                to="/staff/projects"
                className="group rounded-xl border border-border bg-background/70 p-4 transition-colors hover:border-primary/40 hover:bg-background"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                      {p.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {p.client ? (
                        <>
                          <span className="font-semibold text-foreground">{p.client.name}</span>
                          {p.client.company && <span>· {p.client.company}</span>}
                          {p.client.am_id && (
                            <span className="font-mono text-[11px]">{p.client.am_id}</span>
                          )}
                        </>
                      ) : (
                        <span>Internal / Unlinked client</span>
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold capitalize text-primary">
                    {p.status.replace("_", " ")}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                    {p.progress}%
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-muted-foreground">
                  {p.role_on_project ? `Role: ${p.role_on_project}` : p.service || "Project member"}
                  {p.due_date ? ` · Due ${new Date(p.due_date).toLocaleDateString()}` : ""}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 backdrop-blur-md">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-foreground">Priority tasks</h2>
            <Link
              to="/staff/tasks"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {open.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing open. Great work.</p>
          ) : (
            <ul className="space-y-3">
              {open.slice(0, 6).map((t) => {
                const proj = t.project_id ? projectMap.get(t.project_id) : undefined;
                return (
                  <li key={t.id} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
                      <p className="text-xs capitalize text-muted-foreground">
                        {t.status.replace("_", " ")} · {t.priority}
                        {t.due_date ? ` · due ${new Date(t.due_date).toLocaleDateString()}` : ""}
                      </p>
                      {proj && (
                        <p className="truncate text-[11px] text-primary">
                          {proj.title}
                          {proj.client ? ` · ${proj.client.name}` : ""}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 backdrop-blur-md">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-foreground">Latest updates</h2>
            <Link
              to="/staff/notifications"
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No updates yet.</p>
          ) : (
            <ul className="space-y-3">
              {notifications.slice(0, 6).map((n) => (
                <li key={n.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Quick link to shared documents */}
      {docs.length > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-3.5 text-sm backdrop-blur-md">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <FileText className="h-4 w-4 text-primary" />
            <span>
              <strong className="font-semibold text-foreground">{docs.length}</strong> resource
              {docs.length === 1 ? "" : "s"} shared with you
            </span>
          </span>
          <Link
            to="/staff/documents"
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
          >
            Open Resources <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
