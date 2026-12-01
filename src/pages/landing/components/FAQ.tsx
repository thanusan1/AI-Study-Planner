import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "../../../app/components/ui/card";
import { FAQS } from "../data";
import { Reveal } from "./Reveal";

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-24 px-4 py-20 dark:bg-slate-950 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-3xl">
        <Reveal className="mb-10 text-center">
          <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">FAQ</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Questions, answered.
          </h2>
        </Reveal>
        <div className="space-y-3">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            const answerId = `landing-faq-answer-${index}`;
            const questionId = `landing-faq-question-${index}`;

            return (
              <Reveal key={item.question} delay={index * 35}>
                <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3>
                    <button
                      id={questionId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:text-slate-100 sm:text-base"
                    >
                      {item.question}
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform motion-reduce:transition-none ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h3>
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={questionId}
                    hidden={!isOpen}
                    className="px-5 pb-5 text-sm leading-6 text-slate-600 dark:text-slate-300"
                  >
                    {item.answer}
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
