import React from "react";
import { ArrowRight, BookOpen, CheckSquare, GraduationCap } from "lucide-react";
import { HOW_IT_WORKS } from "../data";
import { Reveal } from "./Reveal";

const stepIcons = [GraduationCap, BookOpen, CheckSquare];

export const HowItWorks: React.FC = () => (
  <section
    id="how-it-works"
    className="scroll-mt-24 px-4 py-20 dark:bg-slate-950 sm:px-6 sm:py-24 lg:px-8"
  >
    <div className="mx-auto max-w-7xl">
      <Reveal className="mx-auto mb-14 max-w-2xl text-center">
        <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">How it works</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          Start with a plan. Keep learning.
        </h2>
        <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
          A simple flow that keeps planning and studying connected.
        </p>
      </Reveal>

      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute left-[16.7%] right-[16.7%] top-8 hidden h-px bg-gradient-to-r from-indigo-200 via-violet-300 to-blue-200 dark:from-indigo-900 dark:via-violet-800 dark:to-blue-900 md:block"
        />
        <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
          {HOW_IT_WORKS.map((step, index) => {
            const Icon = stepIcons[index];
            return (
              <li
                key={step.number}
                className="relative flex h-full flex-col items-center text-center"
              >
                <Reveal className="flex h-full flex-col items-center" delay={index * 100}>
                  <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-700 shadow-sm dark:border-indigo-400/20 dark:bg-slate-900 dark:text-indigo-300">
                    <Icon aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <span className="mt-5 text-xs font-bold tracking-[0.16em] text-indigo-600 dark:text-indigo-300">
                    STEP {step.number}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {step.description}
                  </p>
                </Reveal>
                {index < HOW_IT_WORKS.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="absolute -bottom-6 h-4 w-4 rotate-90 text-slate-300 dark:text-slate-700 md:hidden"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  </section>
);
