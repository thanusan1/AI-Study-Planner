import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "../../../app/components/ui/button";
import { Reveal } from "./Reveal";

interface FinalCTAProps {
  onGetStarted: () => void;
}

export const FinalCTA: React.FC<FinalCTAProps> = ({ onGetStarted }) => (
  <section className="px-4 pb-20 pt-6 dark:bg-slate-950 sm:px-6 sm:pb-24 lg:px-8">
    <Reveal className="mx-auto max-w-7xl">
      <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 px-6 py-12 text-white sm:px-10 sm:py-16 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 -z-10 h-80 w-80 rounded-full bg-violet-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 -z-10 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-violet-200">
            <Sparkles aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
            Make space for better study sessions.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">
            Bring your subjects, tasks, focus sessions, and AI tools into one workspace.
          </p>
          <Button
            type="button"
            size="lg"
            className="group mt-7 h-12 rounded-xl bg-white px-6 text-slate-950 hover:bg-indigo-50"
            onClick={onGetStarted}
          >
            Get Started Free
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
            />
          </Button>
        </div>
      </div>
    </Reveal>
  </section>
);
