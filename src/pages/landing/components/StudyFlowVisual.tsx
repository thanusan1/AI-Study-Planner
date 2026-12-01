import React from "react";
import { Activity, BookOpen, CalendarDays, CheckSquare, Clock3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "../../../components/branding/Logo";

const navigationItems: { label: string; icon: LucideIcon }[] = [
  { label: "Overview", icon: Activity },
  { label: "Subjects", icon: BookOpen },
  { label: "Tasks", icon: CheckSquare },
  { label: "Exams", icon: CalendarDays },
  { label: "Focus timer", icon: Clock3 },
];

const overviewItems: { label: string; icon: LucideIcon }[] = [
  { label: "Subjects", icon: BookOpen },
  { label: "Tasks", icon: CheckSquare },
  { label: "Study time", icon: Clock3 },
];

export const StudyFlowVisual: React.FC = () => (
  <div className="relative mx-auto w-full max-w-2xl" aria-label="Dashboard preview">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-indigo-300/25 via-violet-300/15 to-sky-300/25 blur-2xl dark:from-indigo-500/15 dark:via-violet-500/10 dark:to-sky-500/15"
    />
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-indigo-950/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/30">
      <div className="flex min-h-[310px]">
        <aside className="hidden w-40 shrink-0 border-r border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/50 sm:block">
          <div className="mb-5">
            <Logo size="dashboard" className="!h-[34px] !w-[120px]" />
          </div>
          <div className="space-y-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {navigationItems.map(({ label, icon: Icon }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                {label}
              </div>
            ))}
          </div>
        </aside>
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-300">Dashboard preview</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Your study workspace</h2>
            </div>
            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400">Overview</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {overviewItems.map(({ label, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  <Icon aria-hidden="true" className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
                  {label}
                </div>
                <p className="mt-3 text-lg font-semibold text-slate-300 dark:text-slate-600">—</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Study activity</p>
              <span className="text-[10px] text-slate-400">From your recorded sessions</span>
            </div>
            <div className="mt-3 flex h-16 items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
              <p className="text-[10px] text-slate-400">Your activity will appear here</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
