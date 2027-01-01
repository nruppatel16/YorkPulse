"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  ShoppingBag,
  Users,
  MessageCircle,
  GraduationCap,
  ChevronDown,
  Lock,
  ArrowRight,
  CheckCircle2,
  MessageSquarePlus,
  Bug,
  Lightbulb,
  AlertCircle,
  HelpCircle,
  Send,
  Loader2,
  Briefcase,
} from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/stores/auth";
import { api } from "@/services/api";
import { cn } from "@/lib/utils";
import { LandingView } from "@/components/home/LandingView";

// Dashboard features (for authenticated users)
const dashboardFeatures = [
  {
    href: "/vault",
    icon: Shield,
    title: "The Vault",
    description: "Share thoughts anonymously. Vent, confess, or discuss sensitive topics without judgment.",
    statKey: "vault_posts_today" as const,
    statLabel: "posts today",
  },
  {
    href: "/marketplace",
    icon: ShoppingBag,
    title: "Marketplace",
    description: "Trade textbooks, furniture, and electronics with verified York students.",
    statKey: "marketplace_listings" as const,
    statLabel: "active listings",
  },
  {
    href: "/quests",
    icon: Users,
    title: "Side Quests",
    description: "Connect for gym sessions, study groups, coffee meetups, or campus events.",
    statKey: "side_quests_active" as const,
    statLabel: "active quests",
  },
  {
    href: "/courses",
    icon: GraduationCap,
    title: "Link Up",
    description: "Join course-specific rooms for study groups and Q&A, plus a dedicated chat for on-campus residence.",
    statKey: "total_courses" as const,
    statLabel: "courses",
  },
  {
    href: "/messages",
    icon: MessageCircle,
    title: "Messages",
    description: "Private conversations with other students in your York community.",
    statKey: "total_users" as const,
    statLabel: "students",
  },
  {
    href: "/gigs",
    icon: Briefcase,
    title: "Quick Gigs",
    description: "Find help or offer your services to verified York University students.",
    statKey: "active_gigs" as const,
    statLabel: "active gigs",
  },
];

const quickStartSteps = [
  { step: 1, title: "Complete your profile", description: "Add interests and bio", href: "/profile" },
  { step: 2, title: "Join your courses", description: "Find and join class chats", href: "/courses" },
  { step: 3, title: "Browse Marketplace", description: "Find deals on textbooks", href: "/marketplace" },
  { step: 4, title: "Post in The Vault", description: "Share anonymously", href: "/vault" },
  { step: 5, title: "Find activity partners", description: "Join or create quests", href: "/quests" },
];

type DashboardStats = Record<(typeof dashboardFeatures)[number]["statKey"], number>;

function FeatureCard({ feature, stats }: { feature: (typeof dashboardFeatures)[number]; stats?: DashboardStats }) {
  const statValue = stats?.[feature.statKey];
  const Icon = feature.icon;

  return (
    <Link
      href={feature.href}
      className="group flex h-full gap-4 rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-primary"
    >
      <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-primary" strokeWidth={1.75} />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-semibold text-foreground">{feature.title}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-gray-600">{feature.description}</p>
        {/* An empty count says nothing useful, so it's left out */}
        {statValue ? (
          <p className="mt-3 text-sm font-medium text-gray-500">
            {statValue.toLocaleString()} {feature.statLabel}
          </p>
        ) : null}
      </div>
      <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

// Invitation to the campus game
function CampusCard() {
  return (
    <Link href="/campus" className="group relative isolate flex min-h-[220px] items-end overflow-hidden rounded-xl bg-[#2a1a16] p-6 sm:p-8">
      <Image src="/images/home/game-vari.webp" alt="" fill sizes="(min-width: 1152px) 1120px, 100vw" className="-z-10 object-cover object-[50%_45%]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 to-black/5" />
      <div className="text-white">
        <h2 className="text-2xl font-bold sm:text-3xl">Campus Explorer</h2>
        <p className="mt-1 max-w-md text-white/90">Walk the Keele campus in 3D and find its landmarks and stories.</p>
      </div>
      <ArrowRight aria-hidden className="ml-auto size-6 shrink-0 text-white transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

// Quick Start Guide
function QuickStartGuide() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-sm font-medium text-gray-700">Getting Started Guide</span>
        </div>
        <ChevronDown
          className={cn("w-4 h-4 text-gray-400 transition-transform duration-200", isOpen && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-gray-100"
          >
            <div className="p-4 space-y-1">
              {quickStartSteps.map((step, index) => (
                <Link key={step.step} href={step.href}>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors group"
                  >
                    <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-gray-500 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      {step.step}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors truncate">
                        {step.title}
                      </h4>
                      <p className="text-xs text-gray-400 truncate">{step.description}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </motion.div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Safety Banner
function SafetyBanner() {
  return (
    <div className="flex items-center justify-center gap-2 text-xs text-gray-400 py-6 border-t border-gray-100">
      <Lock className="w-3 h-3" />
      <span>
        Your privacy is protected.{" "}
        <Link href="/privacy" className="text-primary hover:underline underline-offset-2">
          Learn more
        </Link>
      </span>
    </div>
  );
}

const feedbackTypes = [
  { value: "suggestion" as const, label: "Suggestion", icon: Lightbulb, color: "text-amber-500" },
  { value: "bug" as const, label: "Bug Report", icon: Bug, color: "text-red-500" },
  { value: "problem" as const, label: "Problem", icon: AlertCircle, color: "text-orange-500" },
  { value: "other" as const, label: "Other", icon: HelpCircle, color: "text-blue-500" },
];

// Feedback Form
function FeedbackForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<"suggestion" | "bug" | "problem" | "other">("suggestion");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (window.location.hash === "#send-feedback") {
      setIsOpen(true);
      setTimeout(() => {
        document.getElementById("send-feedback")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, []);

  const submitMutation = useMutation({
    mutationFn: () => api.feedback.submit({ type, subject, message }),
    onSuccess: (data) => {
      toast({ title: "Feedback Submitted", description: data.message });
      setSubject("");
      setMessage("");
      setType("suggestion");
      setIsOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to submit feedback", variant: "destructive" });
    },
  });

  const isValid = subject.trim().length >= 5 && message.trim().length >= 20;

  return (
    <div id="send-feedback" className="rounded-xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <MessageSquarePlus className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm font-medium text-gray-700">Send Feedback</span>
        </div>
        <ChevronDown
          className={cn("w-4 h-4 text-gray-400 transition-transform duration-200", isOpen && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-gray-100"
          >
            <div className="p-4 space-y-4">
              {/* Feedback Type */}
              <div className="space-y-2">
                <Label className="text-xs text-gray-500">Type</Label>
                <div className="grid grid-cols-4 gap-2">
                  {feedbackTypes.map((ft) => (
                    <button
                      key={ft.value}
                      onClick={() => setType(ft.value)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-lg border transition-all text-xs",
                        type === ft.value
                          ? "border-primary/40 bg-primary/5 text-gray-900"
                          : "border-gray-200 hover:border-gray-300 text-gray-500"
                      )}
                    >
                      <ft.icon className={cn("w-4 h-4", type === ft.value ? ft.color : "text-gray-400")} />
                      <span>{ft.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <Label htmlFor="feedback-subject" className="text-xs text-gray-500">Subject</Label>
                <Input
                  id="feedback-subject"
                  placeholder="Brief summary..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                  className="h-9 text-sm"
                />
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <Label htmlFor="feedback-message" className="text-xs text-gray-500">Details</Label>
                <Textarea
                  id="feedback-message"
                  placeholder="Describe in detail..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  className="min-h-[100px] text-sm resize-none"
                />
              </div>

              {/* Submit */}
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-gray-400">
                  {subject.length >= 5 && message.length >= 20 ? (
                    <span className="text-emerald-600">Ready to submit</span>
                  ) : (
                    "Min: 5 char subject, 20 char message"
                  )}
                </p>
                <Button
                  onClick={() => submitMutation.mutate()}
                  disabled={!isValid || submitMutation.isPending}
                  size="sm"
                  className="bg-primary hover:bg-york-red-dark h-8 px-3 text-xs"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 mr-1.5" />
                      Submit
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Dashboard View (authenticated users)
function DashboardView() {
  const { user } = useAuthStore();

  const { data: stats } = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: () => api.dashboard.getStats(),
    staleTime: 60000,
  });

  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <h1 className="mb-6 text-3xl font-bold text-foreground sm:text-4xl">Hi, {firstName}</h1>

        <div className="mb-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {dashboardFeatures.map((feature) => (
            <FeatureCard key={feature.href} feature={feature} stats={stats} />
          ))}
        </div>

        <div className="mb-10">
          <CampusCard />
        </div>

        <div className="mb-8 space-y-3">
          <QuickStartGuide />
          <FeedbackForm />
        </div>

        <SafetyBanner />
      </div>
    </div>
  );
}

// Main Page Component
export default function Home() {
  const { isAuthenticated, isHydrated, setHydrated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timeout = setTimeout(() => {
      if (!useAuthStore.getState().isHydrated) {
        setHydrated();
      }
    }, 100);
    return () => clearTimeout(timeout);
  }, [setHydrated]);

  // Before hydration, show landing page so expired JWT users never see skeletons
  if (!mounted || !isHydrated) {
    return <LandingView />;
  }

  return isAuthenticated ? <DashboardView /> : <LandingView />;
}
