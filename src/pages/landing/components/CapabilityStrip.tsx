import React from "react";
import { CAPABILITIES } from "../data";
import { Reveal } from "./Reveal";

export const CapabilityStrip: React.FC = () => (
  <section
    aria-label="ZicZo AI capabilities"
    className="border-y border-slate-200/70 bg-white/70 px-4 py-6 dark:border-slate-800 dark:bg-slate-950/70 sm:px-6 lg:px-8"
  >
    <Reveal className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2.5">
      {CAPABILITIES.map(({ label, icon: Icon }) => (
        <span
          key={label}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        >
          <Icon aria-hidden="true" className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
          {label}
        </span>
      ))}
    </Reveal>
  </section>
);
