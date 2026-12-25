import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { Plus, Pencil, Trash2, Loader2, X, Save, Upload, ImageIcon, GripVertical } from "lucide-react";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import { useAdminSecurity } from "@/components/admin/AdminSecurityProvider";
import { invalidateCmsCache } from "@/lib/use-cms";
import { clearClientServicesCache } from "@/lib/services-cms";

export type FieldType = "text" | "textarea" | "number" | "boolean" | "tags" | "select" | "image" | "media" | "repeater";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  section?: string;
  help?: string;
  subFields?: FieldDef[]; // for repeater
  itemLabel?: string;     // for repeater
}

export interface CrudTableProps {
  table: string;
  title: string;
  fields: FieldDef[];
  listColumns: { key: string; label: string; render?: (row: Record<string, unknown>) => ReactNode }[];
  orderBy?: { column: string; ascending?: boolean };
  defaults?: Record<string, unknown>;
  readOnly?: boolean;
  requireStepUp?: {
    action: string;
    title: string;
    description: string;
  };
}

function ImageUploadField({ value, onChange, table }: { value: string; onChange: (v: string) => void; table: string }) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setErr(null);
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${table}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw error;
      // Free-plan safe: private bucket + long-lived signed URL (works without public buckets).
      const { data, error: signErr } = await supabase.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 50);
      if (signErr || !data?.signedUrl) throw signErr ?? new Error("Could not sign image URL");
      onChange(data.signedUrl);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mt-1.5 space-y-2">
      <div className="flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-espresso/12 bg-sand/40">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-espresso/40" />}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 shadow-sm transition-colors disabled:opacity-60">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {uploading ? "Uploading…" : "Upload from PC"}
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className="rounded-full border border-purple-300 bg-white px-3 py-2 text-xs font-bold text-purple-900 hover:bg-purple-50 transition-colors">Clear</button>
            )}
          </div>
          <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste image URL"
            className="w-full rounded-xl border border-espresso/12 bg-sand/40 px-3 py-2 text-xs outline-none focus:border-cocoa focus:bg-white" />
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); if (inputRef.current) inputRef.current.value = ""; }} />
      {err && <p className="text-xs text-red-600">{err}</p>}
    </div>
  );
}

function FieldEditor({ field, value, onChange, table }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void; table: string }) {
  if (field.type === "textarea") {
    return <textarea rows={4} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}
      className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none focus:border-cocoa focus:bg-white" />;
  }
  if (field.type === "boolean") {
    return (
      <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span className="text-espresso/80">{field.placeholder ?? "Enabled"}</span>
      </label>
    );
  }
  if (field.type === "number") {
    return <input type="number" value={Number(value ?? 0)} onChange={(e) => onChange(Number(e.target.value))}
      className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none focus:border-cocoa focus:bg-white" />;
  }
  if (field.type === "tags") {
    return <input value={(value as string[] | undefined)?.join(", ") ?? ""}
      onChange={(e) => onChange(e.target.value.split(",").map((t) => t.trim()).filter(Boolean))}
      placeholder={field.placeholder ?? "Comma separated"}
      className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none focus:border-cocoa focus:bg-white" />;
  }
  if (field.type === "select") {
    return (
      <select value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none focus:border-cocoa focus:bg-white">
        {field.options?.map((o) => (<option key={o} value={o}>{o}</option>))}
      </select>
    );
  }
  if (field.type === "image") {
    return <ImageUploadField value={String(value ?? "")} onChange={onChange as (v: string) => void} table={table} />;
  }
  if (field.type === "repeater") {
    const items = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
    const setItems = (next: Record<string, unknown>[]) => onChange(next);
    const blank = () => {
      const b: Record<string, unknown> = {};
      (field.subFields ?? []).forEach((sf) => {
        b[sf.name] = sf.type === "boolean" ? false : sf.type === "number" ? 0 : sf.type === "tags" ? [] : "";
      });
      return b;
    };
    return (
      <div className="mt-1.5 space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="rounded-2xl border border-espresso/12 bg-sand/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-espresso/70">
                <GripVertical className="h-3.5 w-3.5" /> {field.itemLabel ?? "Item"} #{idx + 1}
              </div>
              <div className="flex gap-1">
                {idx > 0 && (
                  <button type="button" onClick={() => { const c = [...items]; const previous = c[idx - 1]; const current = c[idx]; if (previous && current) { c[idx - 1] = current; c[idx] = previous; } setItems(c); }}
                    className="rounded-lg border border-espresso/15 px-2 py-1 text-xs font-bold text-espresso hover:bg-white">↑</button>
                )}
                {idx < items.length - 1 && (
                  <button type="button" onClick={() => { const c = [...items]; const current = c[idx]; const next = c[idx + 1]; if (current && next) { c[idx] = next; c[idx + 1] = current; } setItems(c); }}
                    className="rounded-lg border border-espresso/15 px-2 py-1 text-xs font-bold text-espresso hover:bg-white">↓</button>
                )}
                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="rounded-lg border border-red-200 px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="grid gap-3">
              {(field.subFields ?? []).map((sf) => (
                <div key={sf.name}>
                  <label className="text-[10px] font-semibold uppercase tracking-widest text-espresso/60">{sf.label}</label>
                  <FieldEditor field={sf} value={item[sf.name]} onChange={(v) => {
                    const c = [...items]; c[idx] = { ...c[idx], [sf.name]: v }; setItems(c);
                  }} table={table} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setItems([...items, blank()])}
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-espresso/30 px-4 py-2 text-xs font-bold text-espresso hover:border-cocoa hover:bg-sand">
          <Plus className="h-3.5 w-3.5" /> Add {field.itemLabel ?? "item"}
        </button>
      </div>
    );
  }
  return <input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder}
    className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none focus:border-cocoa focus:bg-white" />;
}

export function CrudTable({ table, title, fields, listColumns, orderBy, defaults = {}, readOnly = false, requireStepUp }: CrudTableProps) {
  const { requestStepUp } = useAdminSecurity();
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = (supabase.from as any)(table).select("*");
    if (orderBy) q = q.order(orderBy.column, { ascending: orderBy.ascending ?? true });
    const { data, error } = await q;
    if (error) setError(error.message);
    setRows((data as Record<string, unknown>[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [table]);

  function startCreate() {
    const empty: Record<string, unknown> = { ...defaults };
    fields.forEach((f) => {
      if (!(f.name in empty)) {
        empty[f.name] = f.type === "boolean" ? false : f.type === "number" ? 0 : f.type === "tags" || f.type === "repeater" ? [] : "";
      }
    });
    setEditing(empty);
  }

  async function save() {
    if (!editing) return;
    if (requireStepUp) {
      const ok = await requestStepUp(requireStepUp);
      if (!ok) return;
    }
    setSaving(true);
    setError(null);
    const payload = { ...editing };
    const id = payload["id"] as string | undefined;
    delete payload["created_at"];
    delete payload["updated_at"];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const t: any = (supabase.from as any)(table);
    const res = id ? await t.update(payload).eq("id", id) : await t.insert(payload);
    if (res.error) { setError(res.error.message); setSaving(false); return; }
    invalidateCmsCache(table);
    if (table === "services") clearClientServicesCache();
    setEditing(null);
    setSaving(false);
    load();
  }

  async function remove(id: string) {
    if (!(await confirmAction({ title: "Delete item", description: "Delete this item?", confirmLabel: "Delete" }))) return;
    if (requireStepUp) {
      const ok = await requestStepUp(requireStepUp);
      if (!ok) return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from as any)(table).delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    invalidateCmsCache(table);
    if (table === "services") clearClientServicesCache();
    load();
  }

  // Group fields by section for form rendering
  const groups: { section: string | null; fields: FieldDef[] }[] = [];
  fields.forEach((f) => {
    const sec = f.section ?? null;
    const last = groups[groups.length - 1];
    if (last && last.section === sec) last.fields.push(f);
    else groups.push({ section: sec, fields: [f] });
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-espresso/10 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">{title}</h1>
          <p className="mt-0.5 text-xs font-medium text-foreground/60 tabular-nums">{rows.length} item{rows.length === 1 ? "" : "s"}</p>
        </div>
        {!readOnly && (
          <button onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors whitespace-nowrap">
            <Plus className="h-3.5 w-3.5" /> Add new
          </button>
        )}
      </div>

      {error ? <div className="mb-4 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs text-red-700">{error}</div> : null}

      <div className="overflow-hidden rounded-xl border border-espresso/10 bg-white/65 backdrop-blur-md">
        {loading ? (
          <div className="grid place-items-center p-12"><Loader2 className="h-5 w-5 animate-spin text-cocoa" /></div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-sm text-foreground/55">No items yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-espresso/10 bg-espresso/[0.04] text-left text-xs font-semibold text-espresso/75">
                <tr>
                  {listColumns.map((c) => (<th key={c.key} className="whitespace-nowrap px-4 py-3">{c.label}</th>))}
                  <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/8">
                {rows.map((r) => (
                  <tr key={String(r["id"])} className="hover:bg-white/70 transition-colors">
                    {listColumns.map((c) => (
                      <td key={c.key} className="px-4 py-3 align-middle text-espresso tabular-nums">
                        {c.render ? c.render(r) : String(r[c.key] ?? "")}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right align-middle whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => setEditing(r)} aria-label="Edit row" className="rounded-lg p-1.5 text-espresso/70 hover:bg-espresso/8 hover:text-espresso transition-colors"><Pencil className="h-3.5 w-3.5" /></button>
                        <button onClick={() => remove(String(r["id"]))} aria-label="Delete row" className="rounded-lg p-1.5 text-red-600/80 hover:bg-red-50 hover:text-red-700 transition-colors"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-espresso/45 p-4 backdrop-blur-[2px]" onClick={() => !saving && setEditing(null)}>
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-espresso/12 bg-white/95 p-6 shadow-xl backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between border-b border-espresso/10 pb-3">
              <h2 className="font-display text-lg font-bold text-espresso">{editing["id"] ? "Edit" : "Create"} {title.replace(/s$/, "")}</h2>
              <button onClick={() => setEditing(null)} aria-label="Close modal" className="rounded-lg p-1.5 text-foreground/60 hover:bg-espresso/6 hover:text-espresso"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-6">
              {groups.map((g, gi) => (
                <div key={gi}>
                  {g.section && (
                    <div className="mb-3 border-b border-espresso/10 pb-1.5">
                      <p className="font-display text-xs font-bold tracking-wide text-cocoa">{g.section}</p>
                    </div>
                  )}
                  <div className="grid gap-4">
                    {g.fields.map((f) => (
                      <div key={f.name}>
                        <label className="text-xs font-semibold text-espresso/80">{f.label}</label>
                        {f.help && <p className="mt-0.5 text-[11px] text-foreground/55">{f.help}</p>}
                        <FieldEditor field={f} value={editing[f.name]} onChange={(v) => setEditing({ ...editing, [f.name]: v })} table={table} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-espresso/10 pt-4">
              <button onClick={() => setEditing(null)} disabled={saving} className="rounded-lg border border-espresso/15 bg-white px-4 py-2 text-xs font-semibold text-espresso hover:bg-espresso/5 transition-colors">Cancel</button>
              <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-semibold text-white hover:bg-cocoa transition-colors disabled:opacity-60">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
