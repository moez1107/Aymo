import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { StaffShell, StaffHeading, StaffEmpty } from "@/components/portal/StaffShell";
import { useStaffRows } from "@/lib/use-staff";
import { useAssignedProjects } from "@/lib/use-assigned-projects";
import { supabase } from "@/integrations/supabase/legacy-client";

export const Route = createFileRoute("/staff/tasks")({
  head: () => ({
    meta: [
      { title: "My Tasks — AYMO DIGITAL Team Portal" },
      { name: "description", content: "Every task assigned to you, with client, project, priority and due dates." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <StaffShell module="tasks">{(staff) => <Tasks staffId={staff.id} />}</StaffShell>
  ),
});

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  progress: number;
  due_date: string | null;
  project_id: string | null;
}

const COLUMNS = [
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "review", label: "In review" },
  { key: "done", label: "Completed" },
];

function Tasks({ staffId }: { staffId: string }) {
  const { rows, loading, reload } = useStaffRows<Task>("staff_tasks", staffId, {
    orderBy: "created_at",
  });
  const { projects } = useAssignedProjects(staffId);
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const [view, setView] = useState<"board" | "list">("board");

  async function move(task: Task, status: string) {
    await supabase
      .from("staff_tasks")
      .update({ status, progress: status === "done" ? 100 : task.progress })
      .eq("id", task.id);
    reload();
  }

  return (
    <div>
      <StaffHeading
        title="My tasks"
        subtitle={`${rows.filter((t) => t.status !== "done").length} open of ${rows.length}`}
        right={
          <div className="inline-flex rounded-lg border border-border bg-card p-1">
            {(["board", "list"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <StaffEmpty label="Loading tasks…" />
      ) : rows.length === 0 ? (
        <StaffEmpty label="No tasks assigned yet." />
      ) : view === "board" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((c) => {
            const items = rows.filter((t) => (t.status || "todo") === c.key);
            return (
              <div key={c.key} className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-bold text-foreground">{c.label}</p>
                  <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {items.map((t) => {
                    const proj = t.project_id ? projectMap.get(t.project_id) : undefined;
                    return (
                      <div key={t.id} className="rounded-xl border border-border bg-background p-3">
                        <p className="text-sm font-semibold text-foreground">{t.title}</p>
                        {t.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {t.description}
                          </p>
                        )}
                        {proj && (
                          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
                            <Building2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {proj.title}
                              {proj.client ? ` · ${proj.client.name}` : ""}
                            </span>
                          </p>
                        )}
                        <p className="mt-2 text-[11px] capitalize text-muted-foreground">
                          {t.priority}
                          {t.due_date ? ` · Due ${new Date(t.due_date).toLocaleDateString()}` : ""}
                        </p>
                        <select
                          value={t.status}
                          onChange={(e) => move(t, e.target.value)}
                          className="mt-3 w-full rounded-lg border border-border bg-card px-2 py-1.5 text-xs font-semibold text-foreground"
                        >
                          {COLUMNS.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                  {items.length === 0 && (
                    <p className="py-4 text-center text-xs text-muted-foreground">Nothing here</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-left text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project / Client</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((t) => {
                  const proj = t.project_id ? projectMap.get(t.project_id) : undefined;
                  return (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-semibold text-foreground">{t.title}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {proj ? (
                          <span>
                            <strong className="font-semibold text-foreground">{proj.title}</strong>
                            {proj.client ? ` · ${proj.client.name}` : ""}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">
                        {t.status.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">{t.priority}</td>
                      <td className="px-4 py-3 text-muted-foreground tabular-nums">
                        {t.due_date ? new Date(t.due_date).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
