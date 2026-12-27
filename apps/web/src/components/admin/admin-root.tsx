"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { ConfirmProvider } from "./dialog";
import { ToastProvider } from "./toast";

/**
 * The CMS renders only in the browser: it is behind a sign-in, never indexed,
 * and every screen reads live data from the API. Server-rendering it would
 * only produce a flash of empty chrome. The .cms wrapper (admin.css) sets the
 * compact type scale, hairlines and focus ring for every CMS screen.
 */
export function AdminRoot({ children }: { children: ReactNode }) {
  use(browser("The CMS is a signed-in, browser-only tool."));
  return (
    <div className="cms">
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </div>
  );
}
