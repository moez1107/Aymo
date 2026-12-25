import { useEffect, useState } from "react";
import { dbSelect, type SelectOptions } from "@/lib/rest";

const clientCmsCache = new Map<string, { items: unknown[]; ts: number }>();
const CMS_CACHE_TTL_MS = 60_000;

export function invalidateCmsCache(table?: string): void {
  if (!table) {
    clientCmsCache.clear();
    return;
  }
  const prefix = `${table}:`;
  for (const key of clientCmsCache.keys()) {
    if (key.startsWith(prefix)) clientCmsCache.delete(key);
  }
}

/**
 * Loads published CMS rows from Supabase PostgREST and maps them onto the
 * public site's display shape. Uses a short-lived client cache so revisiting
 * a page does not flash old static fallback images before live rows resolve.
 */
export function useCmsList<TRow extends Record<string, unknown>, TItem>(
  table: string,
  fallback: TItem[],
  mapper: (rows: TRow[]) => TItem[],
  opts: SelectOptions = { eq: { published: true }, order: { column: "sort_order", ascending: true } },
  initialIsLive = false,
): { items: TItem[]; isLive: boolean } {
  const optsKey = JSON.stringify(opts);
  const cacheKey = `${table}:${optsKey}`;

  const [items, setItems] = useState<TItem[]>(() => {
    if (initialIsLive) return fallback;
    if (typeof window !== "undefined") {
      const cached = clientCmsCache.get(cacheKey);
      if (cached && Date.now() - cached.ts < CMS_CACHE_TTL_MS) {
        return cached.items as TItem[];
      }
    }
    return fallback;
  });
  const [isLive, setIsLive] = useState<boolean>(() => {
    if (initialIsLive) return true;
    if (typeof window !== "undefined") {
      const cached = clientCmsCache.get(cacheKey);
      if (cached && Date.now() - cached.ts < CMS_CACHE_TTL_MS) return true;
    }
    return false;
  });

  useEffect(() => {
    let active = true;
    dbSelect<TRow>(table, opts).then((rows) => {
      if (!active || rows.length === 0) return;
      const mapped = mapper(rows);
      if (mapped.length > 0) {
        if (typeof window !== "undefined") {
          clientCmsCache.set(cacheKey, { items: mapped, ts: Date.now() });
        }
        setItems(mapped);
        setIsLive(true);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, optsKey, cacheKey]);

  return { items, isLive };
}

/**
 * Safely merges live CMS rows on top of bundled defaults keyed by slug/name,
 * keeping rich static fields when a DB row leaves optional columns empty.
 */
export function mergeByKey<T>(
  fallback: T[],
  liveItems: Partial<T>[],
  getKey: (item: Partial<T>) => string | undefined,
): T[] {
  if (liveItems.length === 0) return fallback;
  const fallbackMap = new Map<string, T>();
  for (const item of fallback) {
    const key = getKey(item)?.toLowerCase();
    if (key) fallbackMap.set(key, item);
  }
  const merged: T[] = [];
  for (const live of liveItems) {
    const key = getKey(live)?.toLowerCase();
    const base = key ? fallbackMap.get(key) : undefined;
    if (base) {
      merged.push({ ...base, ...stripEmpty(live) } as T);
      if (key) fallbackMap.delete(key);
    } else {
      merged.push(live as T);
    }
  }
  return merged;
}

function stripEmpty<T extends Record<string, unknown>>(obj: Partial<T>): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    (out as Record<string, unknown>)[k] = v;
  }
  return out;
}
