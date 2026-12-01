import React, { useCallback } from "react";
import {
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "./data";
import { AIShowcase } from "./components/AIShowcase";
import { CapabilityStrip } from "./components/CapabilityStrip";
import { FAQ } from "./components/FAQ";
import { FeaturesBento } from "./components/FeaturesBento";
import { FinalCTA } from "./components/FinalCTA";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { Navbar } from "./components/Navbar";
import "./landing.css";

export interface LandingPageProps {
  onGetStarted: () => void;
  onNavigate?: (path: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onNavigate,
}) => {
  const navigateToAuth = useCallback(
    (path: string, fallback: () => void) => {
      if (onNavigate) {
        onNavigate(path);
      } else {
        fallback();
      }
    },
    [onNavigate],
  );

  const handleSignIn = useCallback(
    () => navigateToAuth(SIGN_IN_PATH, onGetStarted),
    [navigateToAuth, onGetStarted],
  );

  const handleGetStarted = useCallback(
    () => navigateToAuth(SIGN_UP_PATH, onGetStarted),
    [navigateToAuth, onGetStarted],
  );

  const navigateToSection = useCallback((id: string) => {
    const section = document.getElementById(id);
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    section.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  return (
    <div className="landing-page min-h-screen overflow-x-hidden bg-white text-slate-900 selection:bg-indigo-100 selection:text-indigo-950 dark:bg-slate-950 dark:text-slate-100 dark:selection:bg-indigo-400/30 dark:selection:text-white">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-lg bg-white px-4 py-2 text-slate-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:ring-2 focus:ring-indigo-500"
      >
        Skip to content
      </a>
      <Navbar
        onSignIn={handleSignIn}
        onGetStarted={handleGetStarted}
        onNavigateToSection={navigateToSection}
      />
      <main id="main-content">
        <Hero
          onGetStarted={handleGetStarted}
          onExploreFeatures={() => navigateToSection("features")}
        />
        <CapabilityStrip />
        <FeaturesBento />
        <AIShowcase />
        <HowItWorks />
        <FAQ />
        <FinalCTA onGetStarted={handleGetStarted} />
      </main>
      <Footer
        onSignIn={handleSignIn}
        onGetStarted={handleGetStarted}
        onNavigateToSection={navigateToSection}
      />
    </div>
  );
};
