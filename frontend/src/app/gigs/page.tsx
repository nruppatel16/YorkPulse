"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Briefcase, Plus, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  cardClass,
  EmptyState,
  FilterChips,
  LoadMore,
  Page,
  PageHeader,
  Segmented,
  SignInPrompt,
} from "@/components/page";
import { useGigs } from "@/hooks/useGigs";
import { useAuthStore } from "@/stores/auth";
import { initials, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { GigType, GigCategory, GigLocation, Gig } from "@/types";

const categoryLabels: Record<GigCategory, string> = {
  academic: "Academic",
  moving: "Moving",
  tech_help: "Tech help",
  errands: "Errands",
  creative: "Creative",
  other: "Other",
};

const locationLabels: Record<GigLocation, string> = {
  on_campus: "On campus",
  off_campus: "Off campus",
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

function GigCard({ gig }: { gig: Gig }) {
  const { poster } = gig;
  const details = [categoryLabels[gig.category], gig.location && locationLabels[gig.location]].filter(Boolean);

  return (
    <Link href={`/gigs/${gig.id}`} className={cn(cardClass, "flex h-full flex-col p-5")}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium text-primary">
          {gig.gig_type === "offering" ? "Offering" : "Needs help"}
        </span>
        <span className="text-base font-semibold tabular-nums">{formatPrice(gig)}</span>
      </div>

      <h2 className="mt-2 line-clamp-2 text-xl font-semibold leading-snug">{gig.title}</h2>
      <p className="mt-1.5 line-clamp-2 text-gray-600">{gig.description}</p>
      <p className="mt-3 text-sm text-gray-600">{details.join(", ")}</p>

      <div className="mt-auto flex items-center gap-2.5 pt-5 text-sm text-gray-600">
        <Avatar className="size-7">
          <AvatarImage src={poster.avatar_url || undefined} alt="" />
          <AvatarFallback className="bg-gray-100 text-[10px] text-gray-600">
            {initials(poster.name)}
          </AvatarFallback>
        </Avatar>
        <span className="truncate font-medium text-foreground">{poster.name}</span>
        {poster.gig_rating_avg > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1" aria-label={`Rated ${poster.gig_rating_avg.toFixed(1)} out of 5`}>
            <Star className="size-3.5 fill-foreground text-foreground" aria-hidden />
            {poster.gig_rating_avg.toFixed(1)}
            {poster.gigs_completed > 0 && ` (${poster.gigs_completed})`}
          </span>
        )}
        <span className="ml-auto shrink-0">{timeAgo(gig.created_at)}</span>
      </div>
    </Link>
  );
}

export default function GigsPage() {
  const { isAuthenticated } = useAuthStore();
  const [gigType, setGigType] = useState<GigType | undefined>(undefined);
  const [category, setCategory] = useState<GigCategory | undefined>(undefined);
  const [location, setLocation] = useState<GigLocation | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "price_low" | "price_high" | "highest_rated">("recent");

  const filters = useMemo(() => ({
    gig_type: gigType,
    category,
    location,
    search: search || undefined,
    sort,
    per_page: 20,
  }), [gigType, category, location, search, sort]);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useGigs(filters);

  const allGigs = data?.pages?.flatMap((page) => page.items) || [];

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="Quick Gigs"
        description="Hire a York student for an hour, or earn some money between classes."
      />
    );
  }

  return (
    <Page>
      <PageHeader title="Quick Gigs" description="Find help, or offer yours, with verified York students.">
        <Button asChild variant="outline" className="shadow-none">
          <Link href="/gigs/my-gigs">My gigs</Link>
        </Button>
        <Button asChild className="hover:bg-york-red-dark">
          <Link href="/gigs/create">
            <Plus />
            Post a gig
          </Link>
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div>
          <Segmented
            label="Type of gig"
            options={[
              { value: "all", label: "All" },
              { value: "offering", label: "Offering" },
              { value: "need_help", label: "Needs help" },
            ]}
            value={gigType ?? "all"}
            onChange={(v) => setGigType(v === "all" ? undefined : (v as GigType))}
          />
        </div>
        <div className="flex flex-1 flex-wrap gap-2">
          <div className="relative min-w-full flex-1 sm:min-w-0">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
            <Input
              aria-label="Search gigs"
              placeholder="Search gigs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-9 shadow-none"
            />
          </div>
          <Select
            value={location ?? "all"}
            onValueChange={(v) => setLocation(v === "all" ? undefined : (v as GigLocation))}
          >
            <SelectTrigger className="h-10! shadow-none" aria-label="Location">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Anywhere</SelectItem>
              {Object.entries(locationLabels).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
            <SelectTrigger className="h-10! shadow-none" aria-label="Sort by">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most recent</SelectItem>
              <SelectItem value="price_low">Price: low to high</SelectItem>
              <SelectItem value="price_high">Price: high to low</SelectItem>
              <SelectItem value="highest_rated">Highest rated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <FilterChips
        label="Filter by category"
        options={[
          { value: "all", label: "All" },
          ...Object.entries(categoryLabels).map(([value, label]) => ({ value, label })),
        ]}
        value={category ?? "all"}
        onChange={(v) => setCategory(v === "all" ? undefined : (v as GigCategory))}
        className="mb-6"
      />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : allGigs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No gigs found"
          description="Try fewer filters, or post what you need."
        >
          <Button asChild className="hover:bg-york-red-dark">
            <Link href="/gigs/create">Post a gig</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {allGigs.map((gig) => (
            <GigCard key={gig.id} gig={gig} />
          ))}
        </div>
      )}
      <LoadMore show={hasNextPage} loading={isFetchingNextPage} onClick={() => fetchNextPage()} />
    </Page>
  );
}
