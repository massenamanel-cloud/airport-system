"use client";
// Shared client hook: polls the demo server and offers a small POST helper.
import { useCallback, useEffect, useState } from "react";
import type { AirportState } from "./types";

export function useAirportState(intervalMs = 1000) {
  const [state, setState] = useState<AirportState | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/state", { cache: "no-store" });
    if (r.ok) setState(await r.json());
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, intervalMs);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [refresh, intervalMs]);

  const post = useCallback(
    async <T = unknown>(path: string, body: unknown): Promise<T> => {
      const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await r.json()) as T;
      refresh();
      return data;
    },
    [refresh],
  );

  return { state, refresh, post };
}
