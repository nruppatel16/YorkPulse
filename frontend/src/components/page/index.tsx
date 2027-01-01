"use client";

import Link from "next/link";
import { Loader2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const widths = {
  /** Feeds and reading: Vault, Messages */
  narrow: "max-w-3xl",
  /** Card grids: Marketplace, Quests, Gigs, Link Up */
  wide: "max-w-6xl",
};

/** Outer wrapper for every signed-in page, so they all line up with the header. */
export function Page({
  width = "wide",
  className,
  children,
}: {
  width?: keyof typeof widths;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full px-4 py-6 sm:px-6 md:py-10", widths[width], className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Buttons shown on the right */
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-8">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-base text-gray-600">{description}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}

/** What a signed-out visitor sees instead of a page. */
export function SignInPrompt({ title, description }: { title: string; description: string }) {
  return (
    <Page>
      <div className="max-w-xl py-10 md:py-20">
        <h1 className="text-4xl font-bold leading-tight md:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-gray-600">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="hover:bg-york-red-dark">
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="shadow-none">
            <Link href="/auth/signup">Create an account</Link>
          </Button>
        </div>
        <p className="mt-4 text-sm text-gray-600">You need a York University email.</p>
      </div>
    </Page>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-gray-300 px-6 py-14 text-center",
        className
      )}
    >
      <Icon className="size-7 text-gray-400" strokeWidth={1.75} aria-hidden />
      <p className="mt-4 font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-gray-600">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** A row of pills that picks one option. Scrolls sideways on phones. */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  /** Read out by screen readers */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 py-1 scrollbar-hide", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
              "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active
                ? "border-foreground bg-foreground text-white"
                : "border-gray-200 bg-white text-gray-600 hover:border-gray-400 hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const segment = "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors";
const segmentState = (active: boolean) =>
  active ? "bg-white text-foreground shadow-sm" : "text-gray-600 hover:text-foreground";

/** Two or three views of the same page, such as List and Map. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; icon?: LucideIcon; href?: string }[];
  value: T;
  onChange?: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-0.5 rounded-lg bg-gray-100 p-1">
      {options.map(({ value: v, label: text, icon: Icon, href }) => {
        const active = v === value;
        const className = cn(segment, segmentState(active));
        const content = (
          <>
            {Icon && <Icon className="size-4" aria-hidden />}
            {text}
          </>
        );
        return href ? (
          <Link key={v} href={href} aria-current={active ? "page" : undefined} className={className}>
            {content}
          </Link>
        ) : (
          <button key={v} type="button" aria-pressed={active} onClick={() => onChange?.(v)} className={className}>
            {content}
          </button>
        );
      })}
    </div>
  );
}

export function LoadMore({
  show,
  loading,
  onClick,
}: {
  show?: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  if (!show) return null;
  return (
    <div className="pt-8 text-center">
      <Button variant="outline" className="shadow-none" onClick={onClick} disabled={loading}>
        {loading && <Loader2 className="animate-spin" />}
        {loading ? "Loading..." : "Load more"}
      </Button>
    </div>
  );
}

/** Shared look for clickable cards. */
export const cardClass =
  "rounded-xl border border-gray-200 bg-white transition-colors hover:border-primary/50";
