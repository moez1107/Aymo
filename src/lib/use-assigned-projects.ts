import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";

export interface AssignedClientInfo {
  id: string | null;
  name: string;
  company: string | null;
  am_id: string | null;
  avatar_url: string | null;
  email: string | null;
}

export interface AssignedProject {
  id: string;
  assignment_id: string | null;
  title: string;
  service: string | null;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  summary: string | null;
  role_on_project: string | null;
  department_slug: string | null;
  repo_url: string | null;
  staging_url: string | null;
  live_url: string | null;
  client_id: string | null;
  client: AssignedClientInfo | null;
  /** True when Postgres RLS allowed reading assignment & client RPC but hid the projects row. */
  projectDetailsRestricted?: boolean;
}

// Helper for legacy / dynamically added RPCs & tables
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase.rpc as any)(fn, args);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fromTable = (table: string) => (supabase.from as any)(table);

interface RpcProjectRow {
  assignment_id: string | null;
  project_id: string;
  title: string;
  service: string | null;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  summary: string | null;
  role_on_project: string | null;
  department_slug: string | null;
  repo_url: string | null;
  staging_url: string | null;
  live_url: string | null;
  client_id: string | null;
  client_name: string | null;
  client_company: string | null;
  client_am_id: string | null;
  client_avatar_url: string | null;
  client_email: string | null;
}

interface RawProject {
  id: string;
  title: string;
  service: string | null;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  summary: string | null;
  client_id: string | null;
  repo_url?: string | null;
  staging_url?: string | null;
  live_url?: string | null;
}

interface RawAssignment {
  id: string;
  project_id: string;
  role_on_project: string | null;
  department_slug: string | null;
  projects: RawProject | null;
}

/**
 * Loads every project assigned to a staff member WITH client info.
 * 1) Tries the `my_assigned_projects()` SECURITY DEFINER RPC (single fast call).
 * 2) Falls back to `project_assignments` + `projects` join + `project_client()` RPC
 *    so client name/company/AM ID still appear even before the SQL patch is run.
 */
export function useAssignedProjects(staffId?: string) {
  const [projects, setProjects] = useState<AssignedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsRlsPatch, setNeedsRlsPatch] = useState(false);

  const load = useCallback(async () => {
    if (!staffId) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNeedsRlsPatch(false);

    // Strategy 1: Preferred combined RPC
    try {
      const { data: rpcRows, error: rpcErr } = await rpc("my_assigned_projects");
      if (!rpcErr && Array.isArray(rpcRows)) {
        const mapped: AssignedProject[] = (rpcRows as RpcProjectRow[]).map((r) => ({
          id: r.project_id,
          assignment_id: r.assignment_id ?? null,
          title: r.title,
          service: r.service ?? null,
          status: r.status || "planning",
          progress: Number(r.progress ?? 0),
          start_date: r.start_date ?? null,
          due_date: r.due_date ?? null,
          summary: r.summary ?? null,
          role_on_project: r.role_on_project ?? null,
          department_slug: r.department_slug ?? null,
          repo_url: r.repo_url ?? null,
          staging_url: r.staging_url ?? null,
          live_url: r.live_url ?? null,
          client_id: r.client_id ?? null,
          client: r.client_name
            ? {
                id: r.client_id ?? null,
                name: r.client_name,
                company: r.client_company ?? null,
                am_id: r.client_am_id ?? null,
                avatar_url: r.client_avatar_url ?? null,
                email: r.client_email ?? null,
              }
            : null,
        }));
        setProjects(mapped);
        setLoading(false);
        return;
      }
    } catch {
      // Fallback below
    }

    // Strategy 2: project_assignments + project_client RPC fallback
    try {
      const { data: assignments } = await fromTable("project_assignments")
        .select(
          "id, project_id, role_on_project, department_slug, projects(id, title, service, status, progress, start_date, due_date, summary, client_id, repo_url, staging_url, live_url)",
        )
        .eq("staff_id", staffId);

      const list = (assignments ?? []) as RawAssignment[];

      // Also include any project_id linked via staff_tasks
      const seen = new Set(list.map((a) => a.project_id));
      const { data: taskLinks } = await fromTable("staff_tasks")
        .select("project_id")
        .eq("staff_id", staffId)
        .not("project_id", "is", null);

      for (const tl of (taskLinks ?? []) as { project_id: string | null }[]) {
        if (tl.project_id && !seen.has(tl.project_id)) {
          seen.add(tl.project_id);
          list.push({
            id: `task-${tl.project_id}`,
            project_id: tl.project_id,
            role_on_project: null,
            department_slug: null,
            projects: null,
          });
        }
      }

      let foundRestricted = false;
      const hydrated: AssignedProject[] = await Promise.all(
        list.map(async (row) => {
          const p = row.projects;
          let client: AssignedClientInfo | null = null;

          // Call SECURITY DEFINER RPC first (works for assigned staff even when portal_clients RLS blocks direct SELECT)
          try {
            const { data: cData, error: cErr } = await rpc("project_client", {
              _project: row.project_id,
            });
            const cRow = Array.isArray(cData) ? cData[0] : cData;
            if (!cErr && cRow && cRow.name) {
              client = {
                id: p?.client_id ?? null,
                name: cRow.name,
                company: cRow.company ?? null,
                am_id: cRow.am_id ?? null,
                avatar_url: cRow.avatar_url ?? null,
                email: null,
              };
            }
          } catch {
            // Try direct select fallback below
          }

          if (!client && p?.client_id) {
            try {
              const { data: directClient } = await fromTable("portal_clients")
                .select("id, name, company, am_id, avatar_url, email")
                .eq("id", p.client_id)
                .maybeSingle();
              if (directClient?.name) {
                client = {
                  id: directClient.id ?? p.client_id,
                  name: directClient.name,
                  company: directClient.company ?? null,
                  am_id: directClient.am_id ?? null,
                  avatar_url: directClient.avatar_url ?? null,
                  email: directClient.email ?? null,
                };
              }
            } catch {
              // ignore
            }
          }

          if (!p) {
            foundRestricted = true;
            return {
              id: row.project_id,
              assignment_id: row.id,
              title: client
                ? `${client.company || client.name} — Assigned Project`
                : "Assigned Project",
              service: row.department_slug ?? null,
              status: "active",
              progress: 0,
              start_date: null,
              due_date: null,
              summary: null,
              role_on_project: row.role_on_project ?? null,
              department_slug: row.department_slug ?? null,
              repo_url: null,
              staging_url: null,
              live_url: null,
              client_id: client?.id ?? null,
              client,
              projectDetailsRestricted: true,
            };
          }

          return {
            id: p.id,
            assignment_id: row.id,
            title: p.title,
            service: p.service ?? null,
            status: p.status || "planning",
            progress: Number(p.progress ?? 0),
            start_date: p.start_date ?? null,
            due_date: p.due_date ?? null,
            summary: p.summary ?? null,
            role_on_project: row.role_on_project ?? null,
            department_slug: row.department_slug ?? null,
            repo_url: p.repo_url ?? null,
            staging_url: p.staging_url ?? null,
            live_url: p.live_url ?? null,
            client_id: p.client_id ?? null,
            client,
          };
        }),
      );

      setNeedsRlsPatch(foundRestricted);
      setProjects(hydrated);
    } catch {
      setProjects([]);
    }

    setLoading(false);
  }, [staffId]);

  useEffect(() => {
    load();
  }, [load]);

  const uniqueClients = new Set(
    projects
      .map((p) => p.client?.id || p.client?.am_id || p.client?.name)
      .filter(Boolean),
  ).size;

  return {
    projects,
    loading,
    reload: load,
    needsRlsPatch,
    projectIds: projects.map((p) => p.id),
    clientCount: uniqueClients,
  };
}
