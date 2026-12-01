import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../app/components/ui/button";
import { Input } from "../app/components/ui/input";
import { Label } from "../app/components/ui/label";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  GraduationCap,
  ArrowLeft,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  Clock,
  Brain,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { Logo } from "./branding/Logo";

interface AuthProps {
  onBackToHome?: () => void;
}

// Feature overview slide: study organization
const SubjectSlide = () => (
  <div className="grid grid-cols-3 gap-3 w-full max-w-sm mx-auto animate-fade-in">
    {[
      { icon: BookOpen, label: "Subjects" },
      { icon: CheckCircle2, label: "Tasks" },
      { icon: TrendingUp, label: "Progress" },
    ].map(({ icon: Icon, label }) => (
      <div key={label} className="flex flex-col items-center gap-3 rounded-2xl border border-indigo-200 bg-white/80 p-4 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-xs font-semibold text-slate-700">{label}</span>
      </div>
    ))}
  </div>
);

// Feature overview slide: focus timer
const PomodoroSlide = () => (
  <div className="flex flex-col items-center justify-center gap-5 py-4 animate-fade-in">
    <div className="flex h-36 w-36 items-center justify-center rounded-full border-[6px] border-indigo-100 bg-indigo-50 text-indigo-600 shadow-inner">
      <Clock className="h-14 w-14" />
    </div>
    <span className="text-sm font-semibold text-slate-700">Focused study sessions</span>
  </div>
);

// Feature overview slide: AI study tools
const QuizSlide = () => (
  <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-indigo-200 bg-white/80 p-8 text-center shadow-sm">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
      <Brain className="h-7 w-7" />
    </div>
    <p className="text-base font-bold text-slate-800">AI-powered study tools</p>
    <p className="text-sm leading-relaxed text-slate-600">Create quizzes, review notes, and explore concepts with guided explanations.</p>
  </div>
);

export const Auth: React.FC<AuthProps> = ({ onBackToHome }) => {
  const {
    login,
    loginWithGoogle,
    register,
    passwordRecovery,
    requestPasswordReset,
    updatePassword,
  } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [registrationNotice, setRegistrationNotice] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const logoSize =
    passwordRecovery || showForgotPassword ? "forgot-password" : "auth";

  // Feature slideshow data
  const slides = [
    {
      title: "Interactive Study Organiser",
      description: "Organise subject material, prioritize tasks, and visualize learning progress in beautiful streaks.",
      component: <SubjectSlide />,
      color: "from-blue-500/20 to-indigo-500/20",
    },
    {
      title: "Custom Pomodoro Focus Timer",
      description: "Boost productivity and lock in focus periods using customized, break-friendly interval timers.",
      component: <PomodoroSlide />,
      color: "from-indigo-500/20 to-purple-500/20",
    },
    {
      title: "AI-Powered Study Assistant",
      description: "Create practice quizzes, review notes, and explore challenging topics with AI.",
      component: <QuizSlide />,
      color: "from-pink-500/20 to-rose-500/20",
    },
  ];

  // Auto slide rotation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Spotlight mouse track
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      await login(email, password);
      toast.success("Welcome back to ZicZo AI!");
    } catch (error: any) {
      toast.error(error.message || "Login failed. Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await loginWithGoogle();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to continue with Google.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const requiresEmailConfirmation = await register(email, password, name);
      if (requiresEmailConfirmation) {
        const notice =
          `We've sent a verification link to ${email}. Verify your email to activate your account, then sign in. If you don't see the email, check your spam folder.`;
        setRegistrationNotice(notice);
        setActiveTab("login");
        toast.success("Check your inbox for a verification link.");
      } else {
        setRegistrationNotice(null);
        toast.success("Account created successfully! Welcome onboard.");
      }
    } catch (error: any) {
      toast.error(error.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordResetRequest = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    setIsLoading(true);
    const email = new FormData(e.currentTarget).get("email") as string;
    try {
      await requestPasswordReset(email);
      toast.success("Password reset instructions have been sent to your email.");
      setShowForgotPassword(false);
    } catch (error: any) {
      toast.error(error.message || "Unable to send password reset instructions.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const password = new FormData(e.currentTarget).get("password") as string;
    try {
      await updatePassword(password);
      window.history.replaceState({}, "", window.location.pathname);
      toast.success("Your password has been updated.");
    } catch (error: any) {
      toast.error(error.message || "Unable to update your password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-light min-h-screen grid lg:grid-cols-12 bg-white text-slate-900 selection:bg-indigo-500/30 overflow-hidden relative">
      
      {/* Decorative background mesh for the entire viewport */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/5 blur-[120px]" />
      </div>

      {/* Back to Home Glass Floating Button */}
      {onBackToHome && (
        <button
          onClick={onBackToHome}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-full transition-all duration-300 backdrop-blur-md shadow-lg group cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>
      )}

      {/* LEFT SIDE: Animated Feature Showcase (Hidden on Mobile) */}
      <div 
        className="lg:col-span-5 hidden lg:flex flex-col justify-between p-12 relative overflow-hidden bg-zinc-950/40 border-r border-white/5 z-10"
        onMouseMove={handleMouseMove}
      >
        {/* Spotlight overlay tracking the cursor */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40 transition-opacity duration-300"
          style={{
            background: `radial-gradient(500px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(99, 102, 241, 0.12), transparent 80%)`
          }}
        />

        {/* Custom grid layout background */}
        <div className="absolute inset-0 pointer-events-none opacity-5 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />

        {/* Floating Academic symbols */}
        <div className="absolute top-24 right-16 text-white/10 animate-float pointer-events-none" style={{ animationDelay: "1.5s" }}>
          <Sparkles className="w-10 h-10" />
        </div>
        <div className="absolute bottom-20 left-12 text-white/5 animate-float pointer-events-none" style={{ animationDelay: "0.5s" }}>
          <Clock className="w-16 h-16" />
        </div>
        <div className="absolute top-1/2 left-8 text-white/5 animate-float pointer-events-none" style={{ animationDelay: "2.5s" }}>
          <BookOpen className="w-12 h-12" />
        </div>

        {/* App Title Section */}
        <div className="relative z-10">
          <Logo size={logoSize} />
        </div>

        {/* Animated Carousel Slides */}
        <div className="relative z-10 my-auto py-12 flex flex-col items-center text-center">
          <div className="h-[210px] w-full flex items-center justify-center mb-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -15, scale: 0.95 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="w-full"
              >
                {slides[currentSlide].component}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="space-y-3.5 max-w-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="text-xl font-bold text-white tracking-tight">
                  {slides[currentSlide].title}
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed mt-2">
                  {slides[currentSlide].description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Slide Navigation Dots */}
            <div className="flex justify-center gap-2 pt-2">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    currentSlide === index ? "w-6 bg-indigo-500" : "w-1.5 bg-white/20 hover:bg-white/40"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom indicator */}
        <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium relative z-10">
          <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
          Your study tools, organized in one place.
        </div>
      </div>

      {/* RIGHT SIDE: Elegant Authentication Form */}
      <div className="lg:col-span-7 col-span-12 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12 z-10 relative min-h-screen">
        <div className="w-full max-w-[420px] my-auto py-12 lg:py-6 space-y-6">
          
          {/* Card Container with custom ambient shadow and border */}
          <div className="relative group/card">
            
            {/* Outer soft glowing backdrop */}
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-[28px] blur-xl opacity-75 group-hover/card:opacity-100 transition duration-1000 pointer-events-none" />
            
            {/* Main glass card */}
            <div className="relative bg-zinc-950/70 border border-white/10 hover:border-white/15 transition-all duration-300 rounded-[22px] sm:rounded-3xl p-5 sm:p-8 backdrop-blur-2xl shadow-2xl">
              
              {/* Header inside the form card */}
              <div className="text-center space-y-2 mb-6">
                <div className="flex justify-center mb-4 lg:hidden">
                  <Logo size={logoSize} />
                </div>
                <h1 className="text-2xl font-extrabold text-white tracking-tight">
                  {passwordRecovery
                    ? "Update your password"
                    : showForgotPassword
                      ? "Reset your password"
                      : activeTab === "login"
                        ? "Welcome Back"
                        : "Create Your Account"}
                </h1>
                <p className="text-xs text-gray-400">
                  {passwordRecovery
                    ? "Choose a new password for your account."
                    : showForgotPassword
                      ? "Enter your email and we will send you a secure reset link."
                      : activeTab === "login"
                    ? "Sign in to continue to your personal learning workspace."
                    : "Create an account to organize your learning and access AI study tools."}
                </p>
              </div>

              {/* Slider tabs selector */}
              {!passwordRecovery && !showForgotPassword && (
              <div className="relative flex bg-white/5 p-1 rounded-xl border border-white/5 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("login");
                    setShowPassword(false);
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg relative z-10 transition-colors duration-300 ${
                    activeTab === "login" ? "text-black" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("register");
                    setShowPassword(false);
                    setRegistrationNotice(null);
                  }}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg relative z-10 transition-colors duration-300 ${
                    activeTab === "register" ? "text-black" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Register
                </button>

                {/* Sliding Indicator */}
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute top-1 bottom-1 left-1 bg-white rounded-lg shadow-md pointer-events-none"
                  style={{
                    width: "calc(50% - 4px)",
                    left: activeTab === "login" ? "4px" : "calc(50% + 0px)",
                  }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              </div>
              )}

              {registrationNotice && activeTab === "login" && (
                <p role="status" className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                  {registrationNotice}
                </p>
              )}

              {/* Animated Login Form */}
              <AnimatePresence mode="wait">
                {passwordRecovery ? (
                  <motion.form
                    key="password-update-form"
                    onSubmit={handlePasswordUpdate}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <Label htmlFor="new-password" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      New Password
                    </Label>
                    <Input
                      id="new-password"
                      name="password"
                      type="password"
                      minLength={8}
                      required
                      disabled={isLoading}
                      className="bg-white/5 border-white/10 text-white rounded-xl h-11 w-full text-sm"
                    />
                    <Button type="submit" disabled={isLoading} className="w-full bg-white text-black font-bold h-11 rounded-xl">
                      {isLoading ? "Updating..." : "Update Password"}
                    </Button>
                  </motion.form>
                ) : showForgotPassword ? (
                  <motion.form
                    key="password-reset-request-form"
                    onSubmit={handlePasswordResetRequest}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <Label htmlFor="reset-email" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      Email Address
                    </Label>
                    <Input
                      id="reset-email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      required
                      disabled={isLoading}
                      className="bg-white/5 border-white/10 text-white rounded-xl h-11 w-full text-sm"
                    />
                    <Button type="submit" disabled={isLoading} className="w-full bg-white text-black font-bold h-11 rounded-xl">
                      {isLoading ? "Sending..." : "Send Reset Link"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(false)}
                      className="w-full text-xs text-gray-400 hover:text-white"
                    >
                      Back to sign in
                    </button>
                  </motion.form>
                ) : activeTab === "login" ? (
                  <motion.form
                    key="login-form"
                    onSubmit={handleLogin}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="login-email" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        Email Address
                      </Label>
                      <div className="relative group/input">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 group-focus-within/input:text-indigo-400 transition-colors">
                          <Mail className="h-4 w-4" />
                        </div>
                        <Input
                          id="login-email"
                          name="email"
                          type="email"
                          placeholder="you@example.com"
                          required
                          disabled={isLoading}
                          className="pl-10 pr-4 bg-white/5 border-white/10 hover:border-white/15 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-gray-600 transition-all rounded-xl h-11 w-full text-sm font-normal"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-[11px] text-gray-400 hover:text-white transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                          Password
                        </Label>
                      </div>
                      <div className="relative group/input">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 group-focus-within/input:text-indigo-400 transition-colors">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="login-password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          required
                          disabled={isLoading}
                          className="pl-10 pr-10 bg-white/5 border-white/10 hover:border-white/15 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-gray-600 transition-all rounded-xl h-11 w-full text-sm font-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-white transition-colors cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-white text-black hover:bg-gray-100 font-bold h-11 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-6"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Sign In
                          <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </motion.form>
                ) : (
                  /* Animated Register Form */
                  <motion.form
                    key="register-form"
                    onSubmit={handleRegister}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="register-name" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        Full Name
                      </Label>
                      <div className="relative group/input">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 group-focus-within/input:text-indigo-400 transition-colors">
                          <User className="h-4 w-4" />
                        </div>
                        <Input
                          id="register-name"
                          name="name"
                          type="text"
                          placeholder="Your name"
                          required
                          disabled={isLoading}
                          className="pl-10 pr-4 bg-white/5 border-white/10 hover:border-white/15 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-gray-600 transition-all rounded-xl h-11 w-full text-sm font-normal"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-email" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        Email Address
                      </Label>
                      <div className="relative group/input">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 group-focus-within/input:text-indigo-400 transition-colors">
                          <Mail className="h-4 w-4" />
                        </div>
                        <Input
                          id="register-email"
                          name="email"
                          type="email"
                          placeholder="you@example.com"
                          required
                          disabled={isLoading}
                          className="pl-10 pr-4 bg-white/5 border-white/10 hover:border-white/15 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-gray-600 transition-all rounded-xl h-11 w-full text-sm font-normal"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-password" className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        Password
                      </Label>
                      <div className="relative group/input">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500 group-focus-within/input:text-indigo-400 transition-colors">
                          <Lock className="h-4 w-4" />
                        </div>
                        <Input
                          id="register-password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          required
                          minLength={8}
                          disabled={isLoading}
                          className="pl-10 pr-10 bg-white/5 border-white/10 hover:border-white/15 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder:text-gray-600 transition-all rounded-xl h-11 w-full text-sm font-normal"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-white transition-colors cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-white text-black hover:bg-gray-100 font-bold h-11 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-6"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Create Account
                          <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>

              {!passwordRecovery && !showForgotPassword && (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-3 text-[10px] text-gray-500">
                    <span className="h-px flex-1 bg-white/10" />
                    Or continue with
                    <span className="h-px flex-1 bg-white/10" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={isLoading}
                  >
                    Continue with Google
                  </Button>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
