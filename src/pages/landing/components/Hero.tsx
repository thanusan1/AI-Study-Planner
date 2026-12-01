import React from "react";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "../../../app/components/ui/button";
import { Reveal } from "./Reveal";
import { StudyFlowVisual } from "./StudyFlowVisual";

interface HeroProps {
  onGetStarted: () => void;
  onExploreFeatures: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onGetStarted,
  onExploreFeatures,
}) => (
  <section
    id="hero"
    className="relative isolate scroll-mt-20 overflow-hidden px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_58%),radial-gradient(ellipse_at_75%_35%,rgba(139,92,246,0.08),transparent_42%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.19),transparent_58%),radial-gradient(ellipse_at_75%_35%,rgba(139,92,246,0.11),transparent_42%)]"
    />
    <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
      <Reveal className="mx-auto max-w-3xl text-center lg:mx-0 lg:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm dark:border-indigo-400/20 dark:bg-slate-900/80 dark:text-indigo-200 sm:text-sm">
          <Sparkles aria-hidden="true" className="h-4 w-4" />
          Your Personal AI Learning Workspace.
        </div>
        <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-[-0.045em] text-slate-950 dark:text-white sm:text-6xl lg:text-7xl">
          Study Smarter.
          <span className="mt-1 block bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 bg-clip-text text-transparent dark:from-indigo-300 dark:via-violet-300 dark:to-blue-300">
            Achieve More.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8 lg:mx-0">
          Plan your learning, organize your tasks, and get AI-powered support to
          achieve your learning goals.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
          <Button
            type="button"
            size="lg"
            className="group h-12 rounded-xl bg-indigo-600 px-6 text-white shadow-lg shadow-indigo-600/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            onClick={onGetStarted}
          >
            Get Started Free
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
            />
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="h-12 rounded-xl border-slate-300 bg-white/80 px-6 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:hover:border-indigo-400/50 dark:hover:bg-slate-800"
            onClick={onExploreFeatures}
          >
            Explore features
            <ArrowDown aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </Reveal>
      <Reveal className="mx-auto w-full max-w-2xl lg:mx-0" delay={100}>
        <StudyFlowVisual />
      </Reveal>
    </div>
  </section>
);
