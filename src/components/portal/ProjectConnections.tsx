import { useEffect, useState } from "react";
import { Users, Building2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/legacy-client";

type Member = {
  name: string;
  am_id: string | null;
  department: string | null;
  role_on_project: string | null;
  job_title: string | null;
  avatar_url: string | null;
};

type Client = {
  name: string;
  company: string | null;
  am_id?: string | null;
  avatar_url?: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const legacyTable = (table: string) => (supabase.from as any)(table);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (fn: string, args: Record<string, unknown>) => (supabase.rpc as any)(fn, args);

/** Shows the client a project belongs to (for staff/admin) and the team assigned to it. */
export function ProjectConnections({
  projectId,
  showClient = true,
}: {
  projectId: string;
  showClient?: boolean;
}) {
  const [team, setTeam] = useState<Member[]>([]);
  const [client, setClient] = useState<Client | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      // 1. Fetch team via SECURITY DEFINER RPC first (works reliably under staff & client RLS)
      try {
        const { data: rpcData, error: rpcErr } = await rpc("project_team", { _project: projectId });
        if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
          if (active) setTeam(rpcData as Member[]);
        } else {
          const { data: assignments, error } = await legacyTable("project_assignments")
            .select(
              `
              role_on_project,
              department_slug,
              staff_members (
                name,
                am_id,
                department,
                job_title,
                avatar_url
              )
            `,
            )
            .eq("project_id", projectId);

          if (!error && Array.isArray(assignments) && assignments.length > 0) {
            const members: Member[] = assignments
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              .map((a: any) => {
                const s = a.staff_members;
                if (!s) return null;
                return {
                  name: s.name || "Team Member",
                  am_id: s.am_id ?? null,
                  department: s.department ?? a.department_slug ?? null,
                  role_on_project: a.role_on_project ?? null,
                  job_title: s.job_title ?? null,
                  avatar_url: s.avatar_url ?? null,
                };
              })
              .filter(Boolean) as Member[];

            if (active && members.length > 0) setTeam(members);
          }
        }
      } catch {
        // Ignore gracefully
      }

      // 2. Fetch client via SECURITY DEFINER RPC first so staff can always see who they work for
      if (showClient) {
        try {
          const { data: rpcClient, error: rpcClientErr } = await rpc("project_client", {
            _project: projectId,
          });
          const row = Array.isArray(rpcClient) ? rpcClient[0] : rpcClient;
          if (!rpcClientErr && row && row.name) {
            if (active) {
              setClient({
                name: row.name,
                company: row.company ?? null,
                am_id: row.am_id ?? null,
                avatar_url: row.avatar_url ?? null,
              });
            }
          } else {
            // Fallback for admins or environments with direct SELECT policy
            const { data: proj } = await legacyTable("projects")
              .select("client_id")
              .eq("id", projectId)
              .maybeSingle();

            if (proj?.client_id) {
              const { data: clientData } = await legacyTable("portal_clients")
                .select("name, company, am_id, avatar_url")
                .eq("id", proj.client_id)
                .maybeSingle();

              if (active && clientData?.name) {
                setClient({
                  name: clientData.name,
                  company: clientData.company ?? null,
                  am_id: clientData.am_id ?? null,
                  avatar_url: clientData.avatar_url ?? null,
                });
              }
            }
          }
        } catch {
          // Ignore gracefully
        }
      }
    }

    if (projectId) {
      loadData();
    }

    return () => {
      active = false;
    };
  }, [projectId, showClient]);

  if (!team.length && !client) return null;

  return (
    <div className="mt-4 space-y-2.5 border-t border-border pt-3 text-xs">
      {showClient && client && (
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          {client.avatar_url ? (
            <img
              src={client.avatar_url}
              alt={client.name}
              className="h-5 w-5 rounded-full object-cover border border-border"
            />
          ) : (
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
          )}
          <span>Client:</span>
          <strong className="font-semibold text-foreground">{client.name}</strong>
          {client.company && <span>· {client.company}</span>}
          {client.am_id && <span className="font-mono text-[11px]">{client.am_id}</span>}
        </div>
      )}

      {team.length > 0 && (
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Users className="h-3.5 w-3.5 text-primary" />
            <span>Assigned Team</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {team.map((m, i) => (
              <span
                key={`${m.am_id ?? m.name}-${i}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 py-1 pl-1 pr-2.5 text-foreground"
              >
                {m.avatar_url ? (
                  <img
                    src={m.avatar_url}
                    alt={m.name}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                    {m.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="font-medium">{m.name}</span>
                <span className="text-[11px] text-muted-foreground">
                  · {m.job_title || m.role_on_project || m.department || "Specialist"}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
