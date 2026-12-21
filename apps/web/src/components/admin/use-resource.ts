"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { messageOf } from "@/lib/api-client";

/**
 * Loads data for a screen. `fetcher` must be stable (useCallback); when it
 * changes the data is fetched again, keeping the old data on screen until the
 * new data arrives (no flicker while filtering).
 */
export function useResource<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    fetcher().then(
      (value) => {
        if (!alive) return;
        setData(value);
        setError(null);
      },
      (e: unknown) => {
        if (alive) setError(messageOf(e));
      },
    );
    return () => {
      alive = false;
    };
  }, [fetcher, nonce]);

  /** Fetch again (after a change, or from a "Try again" button). */
  const reload = useCallback(() => {
    setError(null);
    setNonce((n) => n + 1);
  }, []);

  return { data, error, reload, setData: setData as Dispatch<SetStateAction<T | null>> };
}
