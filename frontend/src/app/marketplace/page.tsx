"use client";

import { useState } from "react";
import Link from "next/link";
import { ImageOff, Loader2, Package, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  EmptyState,
  FilterChips,
  LoadMore,
  Page,
  PageHeader,
  Segmented,
  SignInPrompt,
} from "@/components/page";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useMarketplaceListings, useMyListings, useDeleteListing } from "@/hooks/useMarketplace";
import { useUIStore } from "@/stores/ui";
import { useAuthStore } from "@/stores/auth";
import { useToast } from "@/hooks/use-toast";
import { timeAgo } from "@/lib/time";
import type { MarketplaceListing } from "@/types";

const categories = [
  { value: "all", label: "All" },
  { value: "textbooks", label: "Textbooks" },
  { value: "electronics", label: "Electronics" },
  { value: "furniture", label: "Furniture" },
  { value: "clothing", label: "Clothing" },
  { value: "tickets", label: "Tickets" },
  { value: "services", label: "Services" },
  { value: "other", label: "Other" },
];

const conditions = [
  { value: "all", label: "Any condition" },
  { value: "new", label: "New" },
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
];

function ListingCard({
  listing,
  showDelete,
  onDelete,
}: {
  listing: MarketplaceListing;
  showDelete?: boolean;
  onDelete?: (id: string) => void;
}) {
  const condition = conditions.find((c) => c.value === listing.condition)?.label || listing.condition;
  const price = Number(listing.price);
  const sold = listing.status === "sold";

  return (
    <div className="group">
      <Link href={`/marketplace/${listing.id}`} className="block">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
          {listing.images && listing.images.length > 0 ? (
            <img
              src={listing.images[0]}
              alt={listing.title}
              className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${sold ? "opacity-50" : ""}`}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-sm text-gray-600">
              <ImageOff className="size-6" strokeWidth={1.75} aria-hidden />
              No photo
            </div>
          )}
          {sold && (
            <span className="absolute left-3 top-3 rounded-md bg-foreground px-2 py-1 text-xs font-semibold text-white">
              Sold
            </span>
          )}
        </div>
        <div className="pt-3">
          <p className="text-lg font-semibold tabular-nums">
            {price === 0 ? "Free" : `$${price.toFixed(2)}`}
          </p>
          <h2 className="line-clamp-2 font-sans! font-medium leading-snug tracking-normal! group-hover:text-primary">
            {listing.title}
          </h2>
          <p className="mt-1 text-sm text-gray-600">{condition}</p>
          <p className="truncate text-sm text-gray-600">
            {listing.seller.name}, {timeAgo(listing.created_at)}
          </p>
        </div>
      </Link>

      {/* Delete button for owner */}
      {showDelete && onDelete && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDelete(listing.id)}
          className="mt-3 w-full text-gray-600 shadow-none hover:text-destructive"
        >
          <Trash2 />
          Delete
        </Button>
      )}
    </div>
  );
}

const gridClass = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6";

function GridSkeleton() {
  return (
    <div className={gridClass}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i}>
          <Skeleton className="aspect-square rounded-xl" />
          <Skeleton className="mt-3 h-6 w-1/3" />
          <Skeleton className="mt-2 h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}

export default function MarketplacePage() {
  const [activeTab, setActiveTab] = useState<"browse" | "my-listings">("browse");
  const [category, setCategory] = useState<string>("all");
  const [condition, setCondition] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { openCreateModal } = useUIStore();
  const { isAuthenticated } = useAuthStore();
  const { toast } = useToast();
  const deleteListingMutation = useDeleteListing();

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useMarketplaceListings({
      category: category === "all" ? undefined : category,
      condition: condition === "all" ? undefined : condition,
      search: searchQuery || undefined,
      per_page: 20,
    });

  const {
    data: myListingsData,
    isLoading: isLoadingMyListings,
    isFetchingNextPage: isFetchingNextMyListings,
    hasNextPage: hasNextMyListings,
    fetchNextPage: fetchNextMyListings,
  } = useMyListings();

  const listings = data?.pages.flatMap((page) => page.items) || [];
  const myListings = myListingsData?.pages.flatMap((page) => page.items) || [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(search);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteListingMutation.mutateAsync(deleteId);
      toast({ title: "Listing deleted" });
      setDeleteId(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete listing",
        variant: "destructive",
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="Marketplace"
        description="Textbooks, furniture and everything else, bought and sold between verified York students."
      />
    );
  }

  const isFiltered = category !== "all" || condition !== "all" || !!searchQuery;

  return (
    <Page>
      <PageHeader title="Marketplace" description="Buy and sell with verified York students.">
        <Button onClick={() => openCreateModal("marketplace")} className="hover:bg-york-red-dark">
          <Plus />
          Sell something
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <Segmented
          label="Whose listings"
          options={[
            { value: "browse", label: "Browse" },
            { value: "my-listings", label: "My listings" },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
        {activeTab === "browse" && (
          <div className="flex flex-1 gap-2">
            <form onSubmit={handleSearch} className="relative flex-1" role="search">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
              <Input
                aria-label="Search listings"
                placeholder="Search listings"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 pl-9 shadow-none"
              />
            </form>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger className="h-10! shrink-0 shadow-none" aria-label="Condition">
                <SelectValue placeholder="Condition" />
              </SelectTrigger>
              <SelectContent>
                {conditions.map((cond) => (
                  <SelectItem key={cond.value} value={cond.value}>
                    {cond.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {activeTab === "browse" ? (
        <>
          <FilterChips
            label="Filter by category"
            options={categories}
            value={category}
            onChange={setCategory}
            className="mb-6"
          />
          {isLoading ? (
            <GridSkeleton />
          ) : listings.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title={isFiltered ? "Nothing matches that" : "Nothing for sale yet"}
              description={
                isFiltered
                  ? "Try another category, condition or search."
                  : "Got a textbook you're done with? List it first."
              }
            >
              <Button onClick={() => openCreateModal("marketplace")} className="hover:bg-york-red-dark">
                Sell something
              </Button>
            </EmptyState>
          ) : (
            <div className={gridClass}>
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
          <LoadMore show={hasNextPage} loading={isFetchingNextPage} onClick={() => fetchNextPage()} />
        </>
      ) : (
        <>
          {isLoadingMyListings ? (
            <GridSkeleton />
          ) : myListings.length === 0 ? (
            <EmptyState
              icon={Package}
              title="You haven't listed anything"
              description="Add a photo and a price, and it shows up for every verified student."
            >
              <Button onClick={() => openCreateModal("marketplace")} className="hover:bg-york-red-dark">
                Create a listing
              </Button>
            </EmptyState>
          ) : (
            <div className={gridClass}>
              {myListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} showDelete onDelete={setDeleteId} />
              ))}
            </div>
          )}
          <LoadMore
            show={hasNextMyListings}
            loading={isFetchingNextMyListings}
            onClick={() => fetchNextMyListings()}
          />
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this listing?</DialogTitle>
            <DialogDescription>
              This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              variant="destructive"
              disabled={deleteListingMutation.isPending}
            >
              {deleteListingMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
