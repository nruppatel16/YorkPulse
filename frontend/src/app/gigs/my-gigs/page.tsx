"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Star,
  CheckCircle,
  GraduationCap,
  Package,
  Monitor,
  ShoppingBag,
  Palette,
  MoreHorizontal,
  Plus,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignInPrompt } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMyGigs } from "@/hooks/useGigs";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import type { GigCategory, GigLocation, Gig, GigResponse } from "@/types";

const categoryConfig: Record<GigCategory, { label: string; icon: typeof GraduationCap }> = {
  academic: { label: "Academic", icon: GraduationCap },
  moving: { label: "Moving", icon: Package },
  tech_help: { label: "Tech Help", icon: Monitor },
  errands: { label: "Errands", icon: ShoppingBag },
  creative: { label: "Creative", icon: Palette },
  other: { label: "Other", icon: MoreHorizontal },
};

const locationLabels: Record<GigLocation, string> = {
  on_campus: "On Campus",
  off_campus: "Off Campus",
  online: "Online",
};

function isNegotiable(gig: Gig): boolean {
  return gig.price_type === "negotiable" || (!gig.price_min && !gig.price_max);
}

function formatPrice(gig: Gig): string {
  if (isNegotiable(gig)) return "Negotiable";

  const suffix = gig.price_type === "hourly" ? "/hr" : "";

  if (gig.price_min && gig.price_max && gig.price_min !== gig.price_max) {
    return `$${gig.price_min}-${gig.price_max}${suffix}`;
  }

  const price = gig.price_min || gig.price_max;
  return `$${price}${suffix}`;
}

function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function GigCard({ gig }: { gig: Gig }) {
  const isOffering = gig.gig_type === "offering";

  return (
    <Link href={`/gigs/${gig.id}`}>
      <motion.div
        className="p-4 rounded-xl bg-white border border-gray-200 transition-colors cursor-pointer hover:border-primary/50"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="text-xs bg-gray-100 text-gray-700"
            >
              {isOffering ? "Offering" : "Needs help"}
            </Badge>
            <Badge
              variant="secondary"
              className="text-xs capitalize"
            >
              {gig.status.replace("_", " ")}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-sm text-primary">
            {isNegotiable(gig) && <MessageCircle className="w-3.5 h-3.5" />}
            {formatPrice(gig)}
          </span>
        </div>

        {/* Title */}
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{gig.title}</h3>

        {/* Meta */}
        <div className="flex items-center gap-3 text-xs text-gray-400">
          {gig.response_count > 0 && (
            <span>{gig.response_count} response{gig.response_count !== 1 ? "s" : ""}</span>
          )}
          <span>{gig.view_count} views</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {timeAgo(gig.created_at)}
          </span>
        </div>
      </motion.div>
    </Link>
  );
}

function ResponseCard({ response }: { response: GigResponse }) {
  return (
    <div
      className="p-4 rounded-xl bg-white border border-gray-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-gray-400 mb-1">Responded to</p>
          <Link href={`/gigs/${response.gig_id}`} className="font-medium hover:text-primary transition-colors">
            View gig
          </Link>
        </div>
        <Badge
          variant="secondary"
          className="text-xs capitalize"
        >
          {response.status}
        </Badge>
      </div>

      {response.message && (
        <p className="text-sm text-gray-500 line-clamp-2 mb-2">{response.message}</p>
      )}

      {response.proposed_price && (
        <p className="text-sm text-primary mb-2">
          Proposed: ${response.proposed_price}
        </p>
      )}

      <p className="text-xs text-gray-400 flex items-center gap-1">
        <Clock className="w-3 h-3" />
        {timeAgo(response.created_at)}
      </p>
    </div>
  );
}

export default function MyGigsPage() {
  const [tab, setTab] = useState("posted");
  const { isAuthenticated } = useAuthStore();
  const { data, isLoading } = useMyGigs("all");

  const postedGigs = data?.posted || [];
  const respondedGigs = data?.responded || [];

  // Auth guard
  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="My gigs"
        description="Sign in to see the gigs you posted and the ones you answered."
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 md:py-10">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href="/gigs">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl leading-tight font-bold">My gigs</h1>
          <p className="text-gray-500 text-sm">Manage your gigs and responses</p>
        </div>
        <Button asChild className="bg-primary hover:bg-york-red-dark text-white">
          <Link href="/gigs/create">
            <Plus className="w-4 h-4 mr-2" />
            New gig
          </Link>
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full mb-6">
          <TabsTrigger value="posted" className="flex-1">
            Posted ({postedGigs.length})
          </TabsTrigger>
          <TabsTrigger value="responded" className="flex-1">
            Responded ({respondedGigs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posted">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-xl" />
              ))}
            </div>
          ) : postedGigs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 mb-4">You haven&apos;t posted any gigs yet</p>
              <Button asChild>
                <Link href="/gigs/create">Post your first gig</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {postedGigs.map((gig) => (
                <GigCard key={gig.id} gig={gig} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="responded">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-xl" />
              ))}
            </div>
          ) : respondedGigs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 mb-4">You haven&apos;t responded to any gigs yet</p>
              <Button asChild variant="outline">
                <Link href="/gigs">Browse gigs</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {respondedGigs.map((response) => (
                <ResponseCard key={response.id} response={response} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
