"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export interface ExperimentLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}

export function ExperimentLayout({ children, sidebar }: ExperimentLayoutProps) {
  // Phones only: the controls sit in a bottom panel that can be hidden.
  const [open, setOpen] = useState(true);

  useEffect(() => {
    // Lock body scroll while in immersive mode
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 bg-surface overflow-hidden text-[var(--text-main)] font-sans">
      {/* ─── Main Content Area (Fullscreen Visualization) ─── */}
      <div
        className={`absolute inset-x-0 top-0 isolate md:bottom-0 ${
          !sidebar ? "bottom-0" : open ? "bottom-[50dvh]" : "bottom-14"
        }`}
      >
        {children}
      </div>

      {/* ─── Sidebar Area ─── */}
      {sidebar && (
        <div
          className={`absolute inset-x-2 bottom-2 z-10 pointer-events-auto flex flex-col gap-2 md:gap-0 md:inset-x-auto md:bottom-auto md:top-32 md:right-8 md:w-80 lg:w-96 md:h-[80vh] md:max-h-[calc(100vh-8rem)] ${
            open ? "h-[calc(50dvh-0.5rem)]" : ""
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="md:hidden self-center shrink-0 flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[var(--bg-surface-elevated)] border border-[var(--border-main)] shadow-lg"
          >
            {open ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            {open ? "Hide controls" : "Show controls"}
          </button>
          <div className={`flex-1 min-h-0 md:block ${open ? "" : "hidden"}`}>{sidebar}</div>
        </div>
      )}
    </div>
  );
}
