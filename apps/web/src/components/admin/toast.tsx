"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

type Tone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: Tone; action?: { label: string; href: string } };

type ToastApi = {
  /** Use the same verb as the button that caused it: "Published", "Saved as draft". */
  success: (message: string, action?: Toast["action"]) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (tone: Tone, message: string, action?: Toast["action"]) => {
      const id = nextId.current++;
      setToasts((all) => [...all.slice(-3), { id, tone, message, action }]);
      setTimeout(() => dismiss(id), tone === "error" ? 9000 : 5000);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m, a) => push("success", m, a),
      error: (m) => push("error", m),
      info: (m) => push("info", m),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === "error" ? "alert" : "status"}
            className={cx(
              "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-panel border py-3 pr-2 pl-4 shadow-float sm:w-auto",
              toast.tone === "error" ? "border-danger/40 bg-surface text-night" : "border-night bg-night text-paper on-night",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "mt-[0.55rem] size-2 shrink-0 rounded-node",
                toast.tone === "error" ? "bg-danger" : "bg-teal",
              )}
            />
            <p className="flex-1 py-0.5 text-step-0 font-medium">
              {toast.message}
              {toast.action ? (
                <>
                  {" "}
                  <a href={toast.action.href} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
                    {toast.action.label}
                  </a>
                </>
              ) : null}
            </p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss"
              className={cx(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-full",
                toast.tone === "error" ? "text-muted hover:bg-(--cms-hover) hover:text-night" : "text-on-night-muted hover:bg-night-hover hover:text-paper",
              )}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}
