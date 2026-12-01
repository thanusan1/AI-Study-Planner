import React, { useEffect, useState } from "react";
import { ArrowRight, Download, Menu, X } from "lucide-react";
import { Button } from "../../../app/components/ui/button";
import { Logo } from "../../../components/branding/Logo";
import { requestPwaInstall } from "../../../utils/pwaInstall";
import {
  LANDING_NAV_ITEMS,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "../data";

interface NavbarProps {
  onSignIn: () => void;
  onGetStarted: () => void;
  onNavigateToSection: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSignIn,
  onGetStarted,
  onNavigateToSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScrollState = () => {
      const nextState = window.scrollY > 8;
      setScrolled((currentState) =>
        currentState === nextState ? currentState : nextState,
      );
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const navigateToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    event.preventDefault();
    onNavigateToSection(id);
    setMobileMenuOpen(false);
  };

  const navigateToAuth = (
    event: React.MouseEvent<HTMLAnchorElement>,
    handler: () => void,
  ) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    handler();
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-colors duration-200 ${
        scrolled
          ? "border-slate-200/80 bg-white/90 shadow-sm dark:border-slate-800/80 dark:bg-slate-950/90"
          : "border-transparent bg-white/75 dark:bg-slate-950/75"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#hero"
          aria-label="ZicZo AI home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          onClick={(event) => navigateToSection(event, "hero")}
        >
          <Logo size="landing" />
        </a>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 xl:flex"
        >
          {LANDING_NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => navigateToSection(event, item.id)}
              className="rounded-md text-sm font-medium text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:text-indigo-300"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
            onClick={requestPwaInstall}
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Install App
          </Button>
          <Button
            asChild
            variant="ghost"
            className="rounded-xl text-slate-700 hover:text-indigo-700 dark:text-slate-200 dark:hover:text-indigo-300"
          >
            <a
              href={SIGN_IN_PATH}
              onClick={(event) => navigateToAuth(event, onSignIn)}
            >
              Sign In
            </a>
          </Button>
          <Button
            asChild
            className="rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <a
              href={SIGN_UP_PATH}
              onClick={(event) => navigateToAuth(event, onGetStarted)}
            >
              Get Started
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </Button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0 rounded-xl border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200 xl:hidden"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-landing-navigation"
          onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
        >
          {mobileMenuOpen ? (
            <X aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5" />
          )}
        </Button>
      </div>

      <nav
        id="mobile-landing-navigation"
        aria-label="Mobile navigation"
        className={`border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 xl:hidden ${
          mobileMenuOpen ? "block" : "hidden"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-1">
          {LANDING_NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => navigateToSection(event, item.id)}
              className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-200 dark:hover:bg-slate-900 dark:hover:text-indigo-300"
            >
              {item.label}
            </a>
          ))}
          <div className="mt-2 flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button
              asChild
              variant="outline"
              className="flex-1 rounded-xl border-slate-200 dark:border-slate-700"
            >
              <a
                href={SIGN_IN_PATH}
                onClick={(event) => navigateToAuth(event, onSignIn)}
              >
                Sign In
              </a>
            </Button>
            <Button
              asChild
              className="flex-1 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <a
                href={SIGN_UP_PATH}
                onClick={(event) => navigateToAuth(event, onGetStarted)}
              >
                Get Started
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            className="mt-2 w-full rounded-xl border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
            onClick={() => {
              setMobileMenuOpen(false);
              requestPwaInstall();
            }}
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Install App
          </Button>
        </div>
      </nav>
    </header>
  );
};
