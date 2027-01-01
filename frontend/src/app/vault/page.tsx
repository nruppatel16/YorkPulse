"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, MessagesSquare, Plus, Shield } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cardClass,
  EmptyState,
  FilterChips,
  LoadMore,
  Page,
  PageHeader,
  SignInPrompt,
} from "@/components/page";
import { useVaultPosts } from "@/hooks/useVault";
import { useUIStore } from "@/stores/ui";
import { useAuthStore } from "@/stores/auth";
import { initials, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { VaultPost } from "@/types";

const categories = [
  { value: "all", label: "All posts" },
  { value: "academics", label: "Academics" },
  { value: "social", label: "Social" },
  { value: "housing", label: "Housing" },
  { value: "safety", label: "Safety" },
  { value: "mental_health", label: "Mental health" },
  { value: "general", label: "General" },
];

function PostCard({ post }: { post: VaultPost }) {
  const images = post.images ?? [];
  const category = categories.find((c) => c.value === post.category)?.label || post.category;

  return (
    <article className={cn(cardClass, "overflow-hidden")}>
      <Link href={`/vault/${post.id}`} className="block p-5">
        <div className="flex items-center gap-2.5 text-sm text-gray-600">
          {post.is_anonymous ? (
            <span className="flex size-7 items-center justify-center rounded-full bg-gray-100">
              <Shield className="size-3.5 text-gray-600" aria-hidden />
            </span>
          ) : (
            <Avatar className="size-7">
              <AvatarImage src={post.author?.avatar_url || undefined} alt="" />
              <AvatarFallback className="bg-gray-100 text-[10px] text-gray-600">
                {initials(post.author?.name)}
              </AvatarFallback>
            </Avatar>
          )}
          <span className="truncate font-medium text-foreground">
            {post.is_anonymous ? "Anonymous" : post.author?.name || "Unknown"}
          </span>
          <span className="shrink-0">{timeAgo(post.created_at)}</span>
        </div>

        <h2 className="mt-3 line-clamp-2 text-xl font-semibold leading-snug rr-mask">{post.title}</h2>
        <p className="mt-1.5 line-clamp-3 text-gray-600 rr-mask">{post.content}</p>

        <div className="mt-4 flex items-center gap-4 text-sm text-gray-600">
          <span>{category}</span>
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="size-4" aria-hidden />
            {post.comment_count} {post.comment_count === 1 ? "comment" : "comments"}
          </span>
        </div>
      </Link>

      {/* Image strip sits outside the main link so swiping doesn't open the post */}
      {images.length > 0 && (
        <div
          className="flex gap-2 overflow-x-auto px-5 pb-5 scrollbar-hide"
          style={{ scrollSnapType: "x mandatory" }}
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((url, i) => (
            <Link
              key={i}
              href={`/vault/${post.id}`}
              className="relative shrink-0"
              style={{ scrollSnapAlign: "start" }}
            >
              <img
                src={url}
                alt={`Image ${i + 1}`}
                className="h-48 w-auto max-w-[280px] rounded-lg object-cover"
              />
              {images.length > 1 && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                  {i + 1}/{images.length}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}

function PostSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-7 rounded-full" />
        <Skeleton className="h-4 w-28" />
      </div>
      <Skeleton className="mt-4 h-6 w-3/4" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-2/3" />
    </div>
  );
}

export default function VaultPage() {
  const [category, setCategory] = useState<string>("all");
  const { openCreateModal } = useUIStore();
  const { isAuthenticated } = useAuthStore();

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useVaultPosts({
      category: category === "all" ? undefined : category,
      per_page: 20,
    });

  const posts = data?.pages.flatMap((page) => page.items) || [];

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="The Vault"
        description="Ask what you wouldn't ask out loud. Post anonymously to an audience of verified York students."
      />
    );
  }

  return (
    <Page width="narrow">
      <PageHeader title="The Vault" description="Anonymous posts from verified York students.">
        <Button onClick={() => openCreateModal("vault")} className="hover:bg-york-red-dark">
          <Plus />
          New post
        </Button>
      </PageHeader>

      <FilterChips
        label="Filter by topic"
        options={categories}
        value={category}
        onChange={setCategory}
        className="mb-6"
      />

      <div className="space-y-4">
        {isLoading ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={MessagesSquare}
            title="No posts here yet"
            description="Start the conversation. You choose whether your name shows."
          >
            <Button onClick={() => openCreateModal("vault")} className="hover:bg-york-red-dark">
              Write a post
            </Button>
          </EmptyState>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
      <LoadMore show={hasNextPage} loading={isFetchingNextPage} onClick={() => fetchNextPage()} />
    </Page>
  );
}
