import React from "react";
import { Logo } from "../../../components/branding/Logo";
import {
  AI_TOOLS,
  LANDING_NAV_ITEMS,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "../data";

interface FooterProps {
  onSignIn: () => void;
  onGetStarted: () => void;
  onNavigateToSection: (id: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSignIn,
  onGetStarted,
  onNavigateToSection,
}) => {
  const navigateToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    event.preventDefault();
    onNavigateToSection(id);
  };

  const navigateToAuth = (
    event: React.MouseEvent<HTMLAnchorElement>,
    handler: () => void,
  ) => {
    event.preventDefault();
    handler();
  };

  return (
    <footer className="border-t border-slate-200 bg-white px-4 py-10 dark:border-slate-800 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <a
              href="#hero"
              aria-label="ZicZo AI home"
              onClick={(event) => navigateToSection(event, "hero")}
              className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Logo size="landing" />
            </a>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              Your Personal AI Learning Workspace.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Explore
            </h2>
            <ul className="mt-4 space-y-3">
              {LANDING_NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(event) => navigateToSection(event, item.id)}
                    className="text-sm text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:text-indigo-300"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              AI tools
            </h2>
            <ul className="mt-4 space-y-3">
              {AI_TOOLS.map((tool) => (
                <li key={tool.id}>
                  <a
                    href="#ai-tools"
                    onClick={(event) => navigateToSection(event, "ai-tools")}
                    className="text-sm text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:text-indigo-300"
                  >
                    {tool.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Account
            </h2>
            <ul className="mt-4 space-y-3">
              <li>
                <a
                  href={SIGN_IN_PATH}
                  onClick={(event) => navigateToAuth(event, onSignIn)}
                  className="text-sm text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:text-indigo-300"
                >
                  Sign In
                </a>
              </li>
              <li>
                <a
                  href={SIGN_UP_PATH}
                  onClick={(event) => navigateToAuth(event, onGetStarted)}
                  className="text-sm text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-400 dark:hover:text-indigo-300"
                >
                  Get Started
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-500">
          © {new Date().getFullYear()} ZicZo AI.
        </div>
      </div>
    </footer>
  );
};
