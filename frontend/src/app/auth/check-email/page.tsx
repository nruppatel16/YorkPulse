"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function CheckEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const isSignup = searchParams.get("signup") === "true";
  const devToken = searchParams.get("token");

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 text-center"
    >
      <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
        <Mail className="w-8 h-8 text-primary" />
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl leading-tight font-bold">Check your email</h1>
        <p className="text-gray-500">
          We sent a magic link to{" "}
          <span className="text-gray-900 font-medium">{email}</span>
        </p>
      </div>

      <div className="p-4 rounded-lg bg-white border border-gray-200 text-sm text-gray-500">
        <p>
          Click the link in the email to {isSignup ? "complete your signup" : "sign in"}.
          The link will expire in 15 minutes.
        </p>
      </div>

      {/* Dev mode: Direct verification link */}
      {devToken && (
        <div className="p-4 rounded-lg bg-gray-100 border border-gray-200">
          <p className="text-sm text-primary font-medium mb-2">Development Mode</p>
          <p className="text-xs text-gray-500 mb-3">
            Email sending is not configured. Use the link below to verify:
          </p>
          <Button asChild className="w-full bg-primary hover:bg-york-red-dark text-white">
            <Link href={`/auth/verify?token=${encodeURIComponent(devToken)}`}>
              Verify Email (Dev)
            </Link>
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <p className="text-sm text-gray-400">
          Did not receive the email? Check your spam folder or try again.
        </p>
        <Button variant="outline" asChild>
          <Link href={isSignup ? "/auth/signup" : "/auth/login"}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go back
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}

export default function CheckEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      }
    >
      <CheckEmailContent />
    </Suspense>
  );
}
