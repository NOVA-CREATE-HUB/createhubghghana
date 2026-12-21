"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cx } from "@/components/ui/cx";
import { Btn } from "./ui";

/**
 * Modal dialog on the native <dialog> element: the browser traps focus,
 * Escape closes it, and focus returns to the opener.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) {
      opener.current = document.activeElement;
      dialog.showModal();
    }
    // Runs when the dialog closes, and also when Next hides this screen after
    // a navigation (it stays mounted): a modal left open there would make the
    // new screen inert.
    return () => {
      if (!dialog.open) return;
      dialog.close();
      if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus();
    };
  }, [open]);

  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-6xl" } as const;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        "m-auto max-h-[min(92dvh,60rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-panel border border-line bg-surface p-0 text-night shadow-float backdrop:bg-night/45",
        widths[size],
      )}
    >
      {open ? (
        <div className="flex max-h-[min(92dvh,60rem)] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line py-5 pr-4 pl-6">
            <div className="min-w-0 pt-1">
              <h2 id={titleId} className="font-display text-step-1 font-bold">
                {title}
              </h2>
              {description ? <div className="mt-1 text-step--1 text-muted">{description}</div> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-(--cms-hover) hover:text-night"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-[1.125rem]">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {footer ? (
            <div className="flex flex-wrap justify-end gap-3 border-t border-line bg-paper/60 px-6 py-4">{footer}</div>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

type ConfirmOptions = {
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
};

type ConfirmState = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...options, resolve })),
    [],
  );

  const finish = (ok: boolean) => {
    state?.resolve(ok);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={state !== null}
        onClose={() => finish(false)}
        title={state?.title ?? ""}
        size="sm"
        footer={
          <>
            <Btn onClick={() => finish(false)} autoFocus>
              {state?.cancelLabel ?? "Cancel"}
            </Btn>
            <Btn variant={state?.danger ? "danger" : "primary"} onClick={() => finish(true)}>
              {state?.confirmLabel}
            </Btn>
          </>
        }
      >
        <div className="text-step-0 text-night">{state?.body}</div>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const value = useContext(ConfirmContext);
  if (!value) throw new Error("useConfirm must be used inside ConfirmProvider");
  return value;
}
