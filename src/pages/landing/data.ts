import type { LucideIcon } from "lucide-react";
import {
  Activity,
  CalendarDays,
  FileText,
  FileUp,
  GraduationCap,
  Map,
  Sparkles,
  Timer,
  Users,
} from "lucide-react";

export const SIGN_IN_PATH = "/auth?mode=login";
export const SIGN_UP_PATH = "/auth?mode=register";

export const LANDING_NAV_ITEMS = [
  { label: "Features", id: "features" },
  { label: "AI Tools", id: "ai-tools" },
  { label: "How It Works", id: "how-it-works" },
  { label: "FAQ", id: "faq" },
] as const;

export const CAPABILITIES: { label: string; icon: LucideIcon }[] = [
  { label: "Pomodoro", icon: Timer },
  { label: "Co-Study Rooms", icon: Users },
  { label: "AI Doc Hub", icon: FileUp },
  { label: "AI Quiz", icon: Sparkles },
  { label: "AI Notes", icon: FileText },
  { label: "AI Roadmap", icon: Map },
  { label: "AI Tutor", icon: GraduationCap },
];

export const STUDY_FLOW_STEPS = [
  {
    label: "Plan",
    description: "Organize subjects, tasks, and exams.",
    icon: CalendarDays,
    items: ["Subjects", "Tasks", "Exams"],
  },
  {
    label: "Focus",
    description: "Set aside time for a focused session.",
    icon: Timer,
    items: ["Pomodoro"],
  },
  {
    label: "Learn",
    description: "Practice, review, and explore with AI.",
    icon: Sparkles,
    items: ["Quiz", "Notes", "Roadmap", "Tutor", "Doc Hub"],
  },
];

export type BentoKind = "planner" | "pomodoro" | "progress" | "rooms";

export interface BentoFeature {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  kind: BentoKind;
}

export const BENTO_FEATURES: BentoFeature[] = [
  {
    id: "planner",
    title: "Plan the work ahead",
    description:
      "Keep subjects, tasks, and upcoming exams together in your study workspace.",
    icon: CalendarDays,
    kind: "planner",
  },
  {
    id: "pomodoro",
    title: "Make time to focus",
    description:
      "Use the Pomodoro timer to structure focused study sessions and breaks.",
    icon: Timer,
    kind: "pomodoro",
  },
  {
    id: "progress",
    title: "See your progress",
    description:
      "Review study hours, daily streaks, focus velocity, and time by subject.",
    icon: Activity,
    kind: "progress",
  },
  {
    id: "rooms",
    title: "Study alongside others",
    description:
      "Use Co-Study Rooms to join a shared study session with other learners.",
    icon: Users,
    kind: "rooms",
  },
];

export type AiToolId = "quiz" | "notes" | "roadmap" | "tutor" | "docs";

export interface AiTool {
  id: AiToolId;
  label: string;
  icon: LucideIcon;
  description: string;
  bullets: string[];
  previewTitle: string;
  previewDescription: string;
  previewHint: string;
}

export const AI_TOOLS: AiTool[] = [
  {
    id: "quiz",
    label: "Quiz",
    icon: Sparkles,
    description:
      "Turn a topic or study document into practice questions you can use to check your understanding.",
    bullets: ["Choose MCQ, short-answer, or mixed questions", "Practice from your own material", "Review generated quizzes"],
    previewTitle: "Create a quiz",
    previewDescription: "Choose a question style to get started.",
    previewHint: "Your questions will appear here after generation.",
  },
  {
    id: "notes",
    label: "Notes",
    icon: FileText,
    description:
      "Create notes in a format that fits the way you want to review a subject.",
    bullets: ["Make short revision notes", "Generate detailed notes", "Keep notes connected to your study"],
    previewTitle: "Generate study notes",
    previewDescription: "Select short revision or detailed notes.",
    previewHint: "Your notes will appear here after generation.",
  },
  {
    id: "roadmap",
    label: "Roadmap",
    icon: Map,
    description:
      "Break a learning goal into a quick overview or a more detailed plan.",
    bullets: ["Create a quick roadmap", "Build a detailed learning plan", "Keep the next steps visible"],
    previewTitle: "Build a learning roadmap",
    previewDescription: "Choose a quick or detailed plan.",
    previewHint: "Your roadmap will appear here after generation.",
  },
  {
    id: "tutor",
    label: "Tutor",
    icon: GraduationCap,
    description:
      "Explore a topic with an explanation style that matches what you need.",
    bullets: ["Get a simple explanation", "Explore a deeper dive", "Work through a doubt"],
    previewTitle: "Ask your AI tutor",
    previewDescription: "Choose how you would like to explore a topic.",
    previewHint: "Your conversation will appear here.",
  },
  {
    id: "docs",
    label: "Doc Hub",
    icon: FileUp,
    description:
      "Upload your study documents and work with them using the AI study tools.",
    bullets: ["Upload study documents", "Use your material with AI tools", "Keep document work in one hub"],
    previewTitle: "Your study documents",
    previewDescription: "Add a document to begin working with it.",
    previewHint: "Uploaded documents will appear here.",
  },
];

export const HOW_IT_WORKS = [
  {
    number: "01",
    title: "Create an account",
    description: "Sign in to open your private study workspace.",
  },
  {
    number: "02",
    title: "Add subjects and tasks",
    description: "Organize your subjects, assignments, and upcoming exams.",
  },
  {
    number: "03",
    title: "Study and review",
    description: "Use focus sessions and AI tools, then review your activity.",
  },
];

export const FAQS = [
  {
    question: "What can I do with ZicZo AI?",
    answer:
      "Organize subjects, tasks, and exams; use the Pomodoro timer and Co-Study Rooms; and work with AI tools for documents, quizzes, notes, roadmaps, and tutoring.",
  },
  {
    question: "Which AI study tools are available?",
    answer:
      "Use AI Quiz for MCQ, short-answer, or mixed questions; AI Notes for short or detailed notes; AI Roadmap for quick or detailed plans; AI Tutor for explanations and doubts; and AI Doc Hub to work with uploaded documents.",
  },
  {
    question: "Can I use my own study documents?",
    answer:
      "Yes. AI Doc Hub lets you upload study documents and work with them using the AI study tools.",
  },
  {
    question: "Can I use ZicZo AI on mobile?",
    answer:
      "The workspace is designed to adapt across mobile, tablet, laptop, and desktop screens.",
  },
  {
    question: "How does ZicZo AI track progress?",
    answer:
      "The dashboard summarizes completed tasks, study time from focus sessions, daily study streaks, upcoming exams, focus velocity, and time by subject.",
  },
  {
    question: "How do I get started?",
    answer:
      "Create an account, add your subjects and tasks, then use focus sessions and AI study tools as you work.",
  },
];
