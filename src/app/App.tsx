import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { LandingPage } from "../pages/landing/LandingPage";
import { BottomTabBar } from "../components/BottomTabBar";
import { PWAInstallPrompt } from "../components/PWAInstallPrompt";
import { PWAUpdatePrompt } from "../components/PWAUpdatePrompt";
import { Logo } from "../components/branding/Logo";
import { PomodoroProvider } from "../contexts/PomodoroContext";
import { Button } from "./components/ui/button";
import { Toaster } from "./components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { toast } from "sonner";
import databaseService from "../services/databaseService";
import planService from "../services/planService";
import {
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  Calendar,
  Timer,
  Sparkles,
  FileText,
  Map,
  GraduationCap,
  CreditCard,
  LogOut,
  Download,
  Moon,
  Sun,
  Menu,
  X,
  FileUp,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { requestPwaInstall } from "../utils/pwaInstall";

const Auth = React.lazy(() => import("../components/Auth").then((m) => ({ default: m.Auth })));
const Dashboard = React.lazy(() => import("../components/Dashboard").then((m) => ({ default: m.Dashboard })));
const TasksManager = React.lazy(() => import("../components/TasksManager").then((m) => ({ default: m.TasksManager })));
const SubjectsManager = React.lazy(() => import("../components/SubjectsManager").then((m) => ({ default: m.SubjectsManager })));
const ExamsManager = React.lazy(() => import("../components/ExamsManager").then((m) => ({ default: m.ExamsManager })));
const PomodoroTimer = React.lazy(() => import("../components/PomodoroTimer").then((m) => ({ default: m.PomodoroTimer })));
const AiQuizGenerator = React.lazy(() => import("../components/AiQuizGenerator").then((m) => ({ default: m.AiQuizGenerator })));
const AiNotesGenerator = React.lazy(() => import("../components/AiNotesGenerator").then((m) => ({ default: m.AiNotesGenerator })));
const AiRoadmapGenerator = React.lazy(() => import("../components/AiRoadmapGenerator").then((m) => ({ default: m.AiRoadmapGenerator })));
const AiTutorExplain = React.lazy(() => import("../components/AiTutorExplain").then((m) => ({ default: m.AiTutorExplain })));
const OnboardingGuide = React.lazy(() => import("../components/OnboardingGuide").then((m) => ({ default: m.OnboardingGuide })));
const Billing = React.lazy(() => import("../components/Billing").then((m) => ({ default: m.Billing })));
const AiDocumentHub = React.lazy(() => import("../components/AiDocumentHub").then((m) => ({ default: m.AiDocumentHub })));
const CoStudyRooms = React.lazy(() => import("../components/CoStudyRooms").then((m) => ({ default: m.CoStudyRooms })));

type Page =
  | "landing"
  | "auth"
  | "dashboard"
  | "tasks"
  | "subjects"
  | "exams"
  | "pomodoro"
  | "ai-quiz"
  | "ai-notes"
  | "ai-roadmap"
  | "ai-tutor"
  | "billing"
  | "ai-doc-hub"
  | "co-study";

const Sidebar: React.FC<{
  currentPage: Page;
  onPageChange: (page: Page) => void;
}> = ({ currentPage, onPageChange }) => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePlan, setActivePlan] = useState<string>("free");

  useEffect(() => {
    if (user) {
      const userId = user.id;
      planService.getUserPlan(userId).then((p) => {
        setActivePlan(p.plan);
      }).catch((error) => {
        console.error("Failed to load the user's plan:", error);
      });
    }

    const handlePlanChange = (e: any) => {
      setActivePlan(e.detail.plan);
    };

    window.addEventListener("studyPlanChanged", handlePlanChange);
    return () => {
      window.removeEventListener("studyPlanChanged", handlePlanChange);
    };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    onPageChange("landing");
  };

  const navItems = [
    { id: "dashboard" as Page, label: "Dashboard", icon: LayoutDashboard },
    { id: "subjects" as Page, label: "Subjects", icon: BookOpen },
    { id: "tasks" as Page, label: "Tasks", icon: CheckSquare },
    { id: "exams" as Page, label: "Exams", icon: Calendar },
    { id: "pomodoro" as Page, label: "Pomodoro", icon: Timer },
    { id: "co-study" as Page, label: "Co-Study Rooms", icon: Users },
    { id: "ai-doc-hub" as Page, label: "AI Doc Hub", icon: FileUp },
    { id: "ai-quiz" as Page, label: "AI Quiz", icon: Sparkles },
    { id: "ai-notes" as Page, label: "AI Notes", icon: FileText },
    { id: "ai-roadmap" as Page, label: "AI Roadmap", icon: Map },
    { id: "ai-tutor" as Page, label: "AI Tutor", icon: GraduationCap },
    { id: "billing" as Page, label: "Billing & Plans", icon: CreditCard },
  ];

  // Generate dynamic initials for the user avatar
  const initials = useMemo(() => {
    if (!user?.name) return "U";
    return user.name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [user]);

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between p-4 border-b border-border bg-card/90 backdrop-blur-md">
        <Logo size="dashboard" />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={requestPwaInstall}
          >
            <Download className="h-4 w-4" />
            Install App
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-xl hover:bg-accent"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Desktop Sidebar & Mobile Menu */}
      <div
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-card/95 border-r border-border transform transition-transform duration-300 ease-in-out flex flex-col backdrop-blur-md ${
          mobileMenuOpen
            ? "translate-x-0 animate-in slide-in-from-left"
            : "-translate-x-full"
        } lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:flex`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-border hidden lg:flex">
          <Logo size="dashboard" />
        </div>

        {/* Navigation Section */}
        <div className="min-h-0 flex-1 overflow-y-auto py-6 px-4 space-y-6">
          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold text-muted-foreground px-3.5 uppercase tracking-widest opacity-60">
              Workspace
            </div>
            <div className="space-y-1">
              {navItems.map((item) => {
                const isActive = currentPage === item.id;
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? "secondary" : "ghost"}
                    onClick={() => {
                      onPageChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full justify-start gap-3 h-10 px-3.5 rounded-xl transition-all duration-200 relative group overflow-hidden ${
                      isActive
                        ? "bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold border-l-2 border-indigo-500"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/40 font-medium"
                    }`}
                  >
                    <item.icon
                      className={`h-5 w-5 transition-transform duration-200 group-hover:scale-105 ${
                        isActive
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    />
                    <span className="text-sm">{item.label}</span>

                    {/* Tiny hover gradient dot for interactive styling */}
                    {!isActive && (
                      <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-indigo-500 opacity-0 scale-50 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200" />
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="hidden w-full justify-start gap-3 rounded-xl lg:flex"
            onClick={requestPwaInstall}
          >
            <Download className="h-5 w-5" />
            <span className="text-sm">Install App</span>
          </Button>
        </div>

        {/* Profile Card & Bottom Actions */}
        <div className="shrink-0 p-4 pb-[calc(1rem_+_env(safe-area-inset-bottom))] border-t border-border mt-auto bg-background/20 dark:bg-zinc-950/20">
          <div className="flex items-center justify-between mb-4 p-2 bg-background/55 dark:bg-zinc-900/30 rounded-2xl border border-border/40 backdrop-blur-sm">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-indigo-500/10 shrink-0">
                {initials}
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-1">
                  <div className="text-xs font-bold truncate text-foreground leading-tight max-w-[80px]">
                    {user?.name || "Account"}
                  </div>
                  {activePlan === "free" && (
                    <span className="text-[8px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-extrabold px-1 rounded-sm shrink-0">
                      FREE
                    </span>
                  )}
                  {activePlan === "pro" && (
                    <span className="text-[8px] bg-violet-500/20 text-violet-600 dark:text-violet-400 font-extrabold px-1 rounded-sm shrink-0">
                      PRO
                    </span>
                  )}
                  {activePlan === "premium" && (
                    <span className="text-[8px] bg-amber-500/20 text-amber-600 dark:text-amber-400 font-extrabold px-1 rounded-sm shrink-0">
                      PREM
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground truncate leading-none mt-0.5">
                  {user?.email}
                </div>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-xl hover:bg-accent"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="h-4.5 w-4.5 text-amber-500" />
              ) : (
                <Moon className="h-4.5 w-4.5 text-muted-foreground" />
              )}
            </Button>
          </div>

          <Button
            variant="outline"
            className="w-full justify-center text-muted-foreground hover:text-destructive hover:border-destructive/30 rounded-xl h-9.5 text-xs transition-colors"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout Account
          </Button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
};

const AppContent: React.FC = () => {
  const { user, loading, error: authError, passwordRecovery, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>("landing");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStatus, setOnboardingStatus] = useState({
    hasSubject: false,
    hasTask: false,
    hasExam: false,
  });
  const pageContentRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    try {
      await logout();
      setCurrentPage("landing");
    } catch (error) {
      console.error("Failed to log out:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to log out. Please try again.",
      );
    }
  };

  const loadOnboardingStatus = useCallback(async () => {
    if (!user) return;
    const resolvedUserId = user.$id || (user as any)?.id;
    if (!resolvedUserId) return;

    try {
      const [subjects, tasks, exams] = await Promise.all([
        databaseService.getSubjects(resolvedUserId),
        databaseService.getTasks(resolvedUserId, 1),
        databaseService.getExams(resolvedUserId),
      ]);

      const nextStatus = {
        hasSubject: subjects.length > 0,
        hasTask: tasks.length > 0,
        hasExam: exams.length > 0,
      };
      setOnboardingStatus(nextStatus);

      if (typeof window === "undefined") return;
      const storageKey = `studyPlannerOnboarding:${resolvedUserId}`;
      const stored = window.localStorage.getItem(storageKey);

      if (stored === "completed") {
        setShowOnboarding(false);
        return;
      }

      const isBrandNew =
        !nextStatus.hasSubject && !nextStatus.hasTask && !nextStatus.hasExam;

      if (stored !== "active" && isBrandNew) {
        window.localStorage.setItem(storageKey, "active");
        setShowOnboarding(true);
        return;
      }

      if (stored === "active") {
        const completed =
          nextStatus.hasSubject && nextStatus.hasTask && nextStatus.hasExam;
        if (completed) {
          window.localStorage.setItem(storageKey, "completed");
          setShowOnboarding(false);
        } else {
          setShowOnboarding(true);
        }
      }
    } catch (error) {
      console.error("Error loading onboarding status:", error);
    }
  }, [user]);

  // Auto-redirect to dashboard when user logs in
  React.useEffect(() => {
    if (user && (currentPage === "landing" || currentPage === "auth")) {
      setCurrentPage("dashboard");
    }
  }, [user, currentPage]);

  React.useEffect(() => {
    if (user) {
      loadOnboardingStatus();
    } else {
      setShowOnboarding(false);
    }
  }, [user, loadOnboardingStatus]);

  // Invite deep-linking listener
  React.useEffect(() => {
    if (user) {
      const params = new URLSearchParams(window.location.search);
      const joinRoomId = params.get("join");
      if (joinRoomId) {
        window.localStorage.setItem(
          "study_planner_pending_join_room",
          JSON.stringify({
            roomId: joinRoomId,
            inviteToken: params.get("token"),
          }),
        );
        setCurrentPage("co-study");
        // Clear query parameter from the browser URL so it doesn't re-trigger on refresh
        const cleanUrl = window.location.origin + window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }
  }, [user]);

  // Custom navigation event listener
  React.useEffect(() => {
    const handleNavigate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setCurrentPage(customEvent.detail);
      }
    };
    window.addEventListener("navigateToPage", handleNavigate);
    window.addEventListener("navigateToStudyPage", handleNavigate);
    return () => {
      window.removeEventListener("navigateToPage", handleNavigate);
      window.removeEventListener("navigateToStudyPage", handleNavigate);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <Logo size="landing" />
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-lg space-y-4 text-center" role="alert">
          <Logo size="landing" className="mx-auto" />
          <h1 className="text-xl font-semibold">Unable to connect to authentication</h1>
          <p className="text-muted-foreground">{authError}</p>
          <button
            type="button"
            className="text-primary underline underline-offset-4"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  // Show landing page if not logged in and on landing page
  if (!user && currentPage === "landing") {
    return <LandingPage onGetStarted={() => setCurrentPage("auth")} />;
  }

  // Show auth page if not logged in and user clicked get started
  if (!user || passwordRecovery) {
    return (
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Logo size="auth" /></div>}>
        <Auth onBackToHome={() => setCurrentPage("landing")} />
      </Suspense>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 min-h-screen">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      <BottomTabBar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        onLogout={handleLogout}
      />
      <main className="flex-1 w-full min-w-0 transition-all duration-300 pb-20 lg:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
          <Suspense fallback={<div className="min-h-[400px] flex items-center justify-center"><Logo size="dashboard" /></div>}>
            {showOnboarding && (
              <OnboardingGuide
                status={onboardingStatus}
                onNavigate={(page) => {
                  setCurrentPage(page);
                  setTimeout(() => {
                    pageContentRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }, 100);
                }}
                onDismiss={() => {
                  const resolvedUserId = user?.$id || (user as any)?.id;
                  if (resolvedUserId && typeof window !== "undefined") {
                    window.localStorage.setItem(
                      `studyPlannerOnboarding:${resolvedUserId}`,
                      "completed",
                    );
                  }
                  setShowOnboarding(false);
                }}
              />
            )}
            <div ref={pageContentRef}>
            {currentPage === "dashboard" && (
              <Dashboard
                onOpenAiQuiz={() => setCurrentPage("ai-quiz")}
                onOnboardingProgress={loadOnboardingStatus}
              />
            )}
            {currentPage === "tasks" && (
              <TasksManager onOnboardingProgress={loadOnboardingStatus} />
            )}
            {currentPage === "subjects" && (
              <SubjectsManager
                onOnboardingProgress={loadOnboardingStatus}
                onNavigateToGuide={() => {
                  setCurrentPage("dashboard");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
            {currentPage === "exams" && (
              <ExamsManager onOnboardingProgress={loadOnboardingStatus} />
            )}
            {currentPage === "pomodoro" && <PomodoroTimer />}
            {currentPage === "co-study" && (
              <CoStudyRooms onNavigateToBilling={() => setCurrentPage("billing")} />
            )}
            {currentPage === "ai-doc-hub" && <AiDocumentHub />}
            {currentPage === "ai-quiz" && <AiQuizGenerator />}
            {currentPage === "ai-notes" && <AiNotesGenerator />}
            {currentPage === "ai-roadmap" && <AiRoadmapGenerator />}
            {currentPage === "ai-tutor" && <AiTutorExplain />}
            {currentPage === "billing" && <Billing />}
            </div>
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <AuthProvider>
        <PomodoroProvider>
          <AppContent />
          <PWAInstallPrompt />
          <PWAUpdatePrompt />
          <Toaster />
        </PomodoroProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
