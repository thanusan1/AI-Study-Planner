import React from "react";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock3,
  Users,
} from "lucide-react";
import { BENTO_FEATURES, type BentoKind } from "../data";
import { Reveal } from "./Reveal";

const PlannerSnippet: React.FC = () => (
  <div className="grid gap-2 sm:grid-cols-3">
    {[
      { label: "Subjects", icon: BookOpen },
      { label: "Tasks", icon: CheckSquare },
      { label: "Exams", icon: CalendarDays },
    ].map(({ label, icon: Icon }) => (
      <div
        key={label}
        className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-950/60"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Icon aria-hidden="true" className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
          {label}
        </div>
        <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800" />
        <div className="mt-2 h-2 w-2/3 rounded-full bg-slate-100 dark:bg-slate-800" />
      </div>
    ))}
  </div>
);

const PomodoroSnippet: React.FC = () => (
  <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-950/60">
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] border-indigo-100 dark:border-indigo-400/30">
      <Clock3 aria-hidden="true" className="h-5 w-5 text-indigo-600 dark:text-indigo-300" />
    </div>
    <div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Focus session</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Set your timer when you are ready.
      </p>
    </div>
  </div>
);

const ProgressSnippet: React.FC = () => (
  <div className="grid grid-cols-3 gap-2">
    {["Study hours", "Daily streak", "Focus velocity"].map((label) => (
      <div
        key={label}
        className="rounded-xl border border-slate-200 bg-white/80 p-3 dark:border-slate-700 dark:bg-slate-950/60"
      >
        <p className="text-[10px] leading-4 text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-2 text-lg font-bold text-slate-800 dark:text-slate-100">—</p>
      </div>
    ))}
  </div>
);

const RoomsSnippet: React.FC = () => (
  <div className="flex min-h-24 items-center gap-3 rounded-xl border border-slate-200 bg-indigo-50/40 p-4 dark:border-slate-700 dark:bg-slate-950/40">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">
      <Users aria-hidden="true" className="h-5 w-5" />
    </span>
    <div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Co-Study Rooms</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Join a shared study space when you are ready.
      </p>
    </div>
  </div>
);

const snippets: Record<BentoKind, React.FC> = {
  planner: PlannerSnippet,
  pomodoro: PomodoroSnippet,
  progress: ProgressSnippet,
  rooms: RoomsSnippet,
};

const featureLabels: Record<BentoKind, string> = {
  planner: "Planning",
  pomodoro: "Focus",
  progress: "Insights",
  rooms: "Community",
};

export const FeaturesBento: React.FC = () => (
  <section
    id="features"
    className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
  >
    <div className="mx-auto max-w-7xl">
      <Reveal className="mx-auto mb-12 max-w-2xl text-center">
        <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Built for study flow</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          A workspace for the full study cycle
        </h2>
        <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
          Plan your work, focus on one session, and review progress from your own activity.
        </p>
      </Reveal>

      <div className="grid items-stretch gap-5 md:grid-cols-2">
        {BENTO_FEATURES.map((feature, index) => {
          const Icon = feature.icon;
          const Snippet = snippets[feature.kind];
          const isPlanner = feature.kind === "planner";

          return (
            <Reveal
              key={feature.id}
              delay={index * 60}
              className="h-full"
            >
              <article
                className={`flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-950/5 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-400/40 dark:hover:shadow-black/20 sm:rounded-3xl sm:p-6 motion-reduce:transform-none motion-reduce:transition-none ${
                  isPlanner
                    ? "bg-gradient-to-br from-indigo-50/80 via-white to-white dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {featureLabels[feature.kind]}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {feature.title}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {feature.description}
                </p>
                <div className="mt-auto pt-6">
                  <Snippet />
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </div>
  </section>
);
