import React, { useRef, useState } from "react";
import {
  Check,
  FileUp,
} from "lucide-react";
import { AI_TOOLS, type AiToolId } from "../data";
import { Reveal } from "./Reveal";

const ToolPreview: React.FC<{ toolId: AiToolId; hint: string }> = ({
  toolId,
  hint,
}) => {
  if (toolId === "quiz") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Question style</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["MCQ", "Short answer", "Mixed"].map((label, index) => (
              <span
                key={label}
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  index === 0
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/10 dark:text-indigo-200"
                    : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {hint}
        </p>
      </div>
    );
  }

  if (toolId === "notes") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {["Short revision", "Detailed notes"].map((label, index) => (
            <div
              key={label}
              className={`rounded-xl border p-3 text-xs font-medium ${
                index === 0
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/10 dark:text-indigo-200"
                  : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {label}
            </div>
          ))}
        </div>
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {hint}
        </p>
      </div>
    );
  }

  if (toolId === "roadmap") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          {["Goal", "Plan", "Review"].map((label, index) => (
            <React.Fragment key={label}>
              <span className="flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-200">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] text-white dark:bg-indigo-500">
                  {index + 1}
                </span>
                {label}
              </span>
              {index < 2 && <span aria-hidden="true" className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />}
            </React.Fragment>
          ))}
        </div>
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {hint}
        </p>
      </div>
    );
  }

  if (toolId === "tutor") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {["Simple", "Deep dive", "Doubt solving"].map((label) => (
            <span
              key={label}
              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {label}
            </span>
          ))}
        </div>
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {hint}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-950/40">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">
        <FileUp aria-hidden="true" className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">Upload a study document</p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
    </div>
  );
};

export const AIShowcase: React.FC = () => {
  const [activeTool, setActiveTool] = useState<AiToolId>("quiz");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedTool = AI_TOOLS.find((tool) => tool.id === activeTool) ?? AI_TOOLS[0];
  const SelectedIcon = selectedTool.icon;

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % AI_TOOLS.length;
    else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + AI_TOOLS.length) % AI_TOOLS.length;
    } else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = AI_TOOLS.length - 1;
    else return;

    event.preventDefault();
    const nextTool = AI_TOOLS[nextIndex];
    setActiveTool(nextTool.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="ai-tools"
      className="scroll-mt-24 bg-slate-50 px-4 py-20 dark:bg-slate-950 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">AI tools</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            One tool for each kind of study work
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">
            Practice a topic, shape your notes, plan a learning path, or work with your documents.
          </p>
        </Reveal>

        <Reveal>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
            <div
              role="tablist"
              aria-label="AI study tools"
              className="flex flex-wrap gap-1 border-b border-slate-200 p-2 dark:border-slate-800 sm:p-3"
            >
              {AI_TOOLS.map((tool, index) => {
                const Icon = tool.icon;
                const selected = tool.id === activeTool;
                return (
                  <button
                    key={tool.id}
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    id={`ai-tab-${tool.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`ai-panel-${tool.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTool(tool.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      selected
                        ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {tool.label}
                  </button>
                );
              })}
            </div>

            {AI_TOOLS.filter((tool) => tool.id !== activeTool).map((tool) => (
              <div
                key={tool.id}
                id={`ai-panel-${tool.id}`}
                role="tabpanel"
                aria-labelledby={`ai-tab-${tool.id}`}
                hidden
              />
            ))}
            <div
              id={`ai-panel-${selectedTool.id}`}
              role="tabpanel"
              aria-labelledby={`ai-tab-${selectedTool.id}`}
              tabIndex={0}
              className="grid gap-8 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 md:grid-cols-2 md:items-center md:p-8 lg:gap-12"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300">
                  <SelectedIcon aria-hidden="true" className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-semibold text-slate-950 dark:text-white sm:text-2xl">
                  {selectedTool.previewTitle}
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
                  {selectedTool.description}
                </p>
                <ul className="mt-5 space-y-3">
                  {selectedTool.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                    >
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <SelectedIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {selectedTool.previewTitle}
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                    Preview
                  </span>
                </div>
                <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                  {selectedTool.previewDescription}
                </p>
                <ToolPreview toolId={selectedTool.id} hint={selectedTool.previewHint} />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
