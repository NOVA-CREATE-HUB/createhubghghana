"use client";

import type { ContentStatus } from "@create/contract";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, messageOf } from "@/lib/api-client";

export type SaveState = "saved" | "dirty" | "saving" | "error" | "conflict";

export type SaveResult = { updatedAt: string; status: ContentStatus };

export type Conflict = { updatedAt: string; by: string | null; message: string };

type Options<D> = {
  initial: D;
  updatedAt: string;
  save: (doc: D, expectedUpdatedAt: string) => Promise<SaveResult>;
  onSaved?: (result: SaveResult) => void;
  delay?: number;
  enabled: boolean;
};

const serialise = (value: unknown) => JSON.stringify(value);

/**
 * Debounced autosave with one request in flight at a time.
 *
 * - Edits mark the document dirty and save after `delay` ms of quiet.
 * - A 409 stops saving and reports a conflict ("reload" or "keep mine").
 * - A 400 keeps the edits and exposes the field messages.
 * - Network errors offer a retry; nothing typed is ever thrown away.
 */
export function useAutosave<D>({ initial, updatedAt, save, onSaved, delay = 1200, enabled }: Options<D>) {
  const [doc, setDocState] = useState<D>(initial);
  const [state, setState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState<Conflict | null>(null);

  const docRef = useRef(doc);
  const savedRef = useRef(serialise(initial));
  const updatedAtRef = useRef(updatedAt);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  const onSavedRef = useRef(onSaved);
  const blocked = useRef(false);

  useEffect(() => {
    saveRef.current = save;
    onSavedRef.current = onSaved;
  }, [save, onSaved]);

  const isDirty = () => serialise(docRef.current) !== savedRef.current;

  const runSave = useCallback(async (): Promise<boolean> => {
    const sending = docRef.current;
    const body = serialise(sending);
    if (body === savedRef.current) {
      setState("saved");
      return true;
    }
    setState("saving");
    try {
      const result = await saveRef.current(sending, updatedAtRef.current);
      savedRef.current = body;
      updatedAtRef.current = result.updatedAt;
      setLastSavedAt(new Date());
      setError(null);
      setFieldErrors({});
      onSavedRef.current?.(result);
      setState(isDirty() ? "dirty" : "saved");
      return true;
    } catch (e) {
      if (e instanceof ApiClientError && e.isConflict && e.details.updatedAt) {
        blocked.current = true;
        const by = (e.details.updatedBy as { name?: string } | null)?.name ?? null;
        setConflict({ updatedAt: String(e.details.updatedAt), by, message: e.message });
        setState("conflict");
        return false;
      }
      if (e instanceof ApiClientError && Object.keys(e.fields).length) setFieldErrors(e.fields);
      setError(messageOf(e));
      setState("error");
      return false;
    }
  }, []);

  /** Saves now (waiting for any save already running). Resolves true when everything is saved. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (blocked.current) return false;
    while (inFlight.current) await inFlight.current;
    if (!isDirty()) return true;
    const run = runSave();
    inFlight.current = run;
    const ok = await run;
    inFlight.current = null;
    return ok;
  }, [runSave]);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void flush();
    }, delay);
  }, [delay, flush]);

  const setDoc = useCallback(
    (updater: D | ((current: D) => D)) => {
      const next = typeof updater === "function" ? (updater as (c: D) => D)(docRef.current) : updater;
      docRef.current = next;
      setDocState(next);
      if (!enabled || blocked.current) return;
      if (isDirty()) {
        setState((s) => (s === "saving" ? s : "dirty"));
        schedule();
      }
    },
    [enabled, schedule],
  );

  /** Replaces the document with the server's copy (after reload, restore). Not dirty. */
  const reset = useCallback((next: D, nextUpdatedAt: string) => {
    if (timer.current) clearTimeout(timer.current);
    blocked.current = false;
    docRef.current = next;
    savedRef.current = serialise(next);
    updatedAtRef.current = nextUpdatedAt;
    setDocState(next);
    setConflict(null);
    setError(null);
    setFieldErrors({});
    setState("saved");
  }, []);

  /** "Keep mine": overwrite the other person's version with this one. */
  const keepMine = useCallback(async () => {
    if (!conflict) return false;
    updatedAtRef.current = conflict.updatedAt;
    blocked.current = false;
    setConflict(null);
    return flush();
  }, [conflict, flush]);

  const retry = useCallback(() => flush(), [flush]);

  // Warn before closing the tab with unsaved work.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty() || inFlight.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return {
    doc,
    setDoc,
    state,
    lastSavedAt,
    error,
    fieldErrors,
    setFieldErrors,
    conflict,
    flush,
    reset,
    keepMine,
    retry,
    isDirty,
    updatedAtRef,
  };
}
