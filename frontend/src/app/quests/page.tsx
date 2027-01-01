"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Plus,
  MapPin,
  Calendar,
  Clock,
  Loader2,
  Dumbbell,
  BookOpen,
  Utensils,
  Car,
  Gamepad2,
  Sparkles,
  CheckCircle,
  Map,
  List,
  MessageCircle,
  Crown,
  ChevronRight,
  Send,
  Reply,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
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
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useQuests, useMyQuests, useJoinQuest, useQuestMessages, useSendQuestMessage } from "@/hooks/useQuests";
import { useToast } from "@/hooks/use-toast";
import { useUIStore } from "@/stores/ui";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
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
import { initials, timeAgo } from "@/lib/time";
import { QuestMapWrapper } from "@/components/QuestMapWrapper";
import { vibeLevelIcons } from "@/lib/questIcons";
import type { SideQuest, QuestCategory, QuestStatus, VibeLevel } from "@/types";

const categoryConfig: Record<QuestCategory, { label: string; icon: typeof Dumbbell }> = {
  gym: { label: "Gym", icon: Dumbbell },
  food: { label: "Food", icon: Utensils },
  study: { label: "Study", icon: BookOpen },
  game: { label: "Games", icon: Gamepad2 },
  commute: { label: "Commute", icon: Car },
  custom: { label: "Custom", icon: Sparkles },
};

const vibeLevelLabels: Record<VibeLevel, { label: string; icon: LucideIcon }> = {
  chill: { label: "Chill", icon: vibeLevelIcons.chill },
  intermediate: { label: "Intermediate", icon: vibeLevelIcons.intermediate },
  high_energy: { label: "High energy", icon: vibeLevelIcons.high_energy },
  intense: { label: "Intense", icon: vibeLevelIcons.intense },
  custom: { label: "Custom", icon: vibeLevelIcons.custom },
};

const statusLabels: Record<QuestStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  full: "Full",
  completed: "Completed",
  cancelled: "Cancelled",
};

function categoryLabel(quest: SideQuest) {
  return quest.category === "custom" && quest.custom_category
    ? quest.custom_category
    : categoryConfig[quest.category].label;
}

function QuestCard({ quest, joinedQuestIds, pendingQuestIds }: { quest: SideQuest; joinedQuestIds: Set<string>; pendingQuestIds: Set<string> }) {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const joinMutation = useJoinQuest();
  const catConfig = categoryConfig[quest.category];
  const Icon = catConfig.icon;
  const vibeInfo = vibeLevelLabels[quest.vibe_level];

  const isHost = user?.id === quest.host.id;
  const hasJoined = joinedQuestIds.has(quest.id);
  const hasPending = pendingQuestIds.has(quest.id);

  const handleJoin = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await joinMutation.mutateAsync({ id: quest.id });
      toast({
        title: quest.requires_approval ? "Request sent!" : "Joined!",
        description: quest.requires_approval
          ? "The host will review your request"
          : "You've joined the quest",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to join quest",
        variant: "destructive",
      });
    }
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const isTomorrow = d.toDateString() === new Date(now.getTime() + 86400000).toDateString();

    if (isToday) {
      return `Today at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    }
    if (isTomorrow) {
      return `Tomorrow at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    }
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const spotsAvailable = quest.max_participants - quest.current_participants;
  const vibe =
    quest.vibe_level === "custom" && quest.custom_vibe_level ? quest.custom_vibe_level : vibeInfo.label;

  return (
    <div className={cn(cardClass, "relative flex h-full flex-col p-5")}>
      <div className="flex items-center gap-1.5 text-sm text-gray-600">
        <Icon className="size-4 text-primary" aria-hidden />
        <span>{categoryLabel(quest)}</span>
        <span className="ml-auto">{vibe}</span>
      </div>

      <h2 className="mt-3 line-clamp-2 text-xl font-semibold leading-snug">
        {/* The link covers the whole card; the button below sits above it */}
        <Link href={`/quests/${quest.id}`} className="after:absolute after:inset-0 after:rounded-xl">
          {quest.activity}
        </Link>
      </h2>
      {quest.description && (
        <p className="mt-1.5 line-clamp-2 text-gray-600">{quest.description}</p>
      )}

      <div className="mt-4 space-y-1.5 text-sm">
        <p className="flex items-center gap-2">
          <Calendar className="size-4 shrink-0 text-gray-400" aria-hidden />
          {formatTime(quest.start_time)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-gray-400" aria-hidden />
          <span className="truncate">{quest.location}</span>
        </p>
      </div>

      <div className="mt-auto flex items-center gap-2.5 pt-5 text-sm">
        <Avatar className="size-7">
          <AvatarImage src={quest.host.avatar_url || undefined} alt="" />
          <AvatarFallback className="bg-gray-100 text-[10px] text-gray-600">
            {initials(quest.host.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium">{quest.host.name}</p>
          <p className="text-gray-600">
            {quest.status !== "open"
              ? statusLabels[quest.status]
              : spotsAvailable > 0
              ? `${spotsAvailable} ${spotsAvailable === 1 ? "spot" : "spots"} left`
              : "Full"}
          </p>
        </div>

        {isHost ? (
          <span className="shrink-0 font-medium text-gray-600">You&apos;re hosting</span>
        ) : hasJoined ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium">
            <CheckCircle className="size-4 text-primary" aria-hidden />
            Joined
          </span>
        ) : hasPending ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-gray-600">
            <Clock className="size-4" aria-hidden />
            Requested
          </span>
        ) : quest.status === "open" && spotsAvailable > 0 ? (
          <Button
            className="relative z-10 hover:bg-york-red-dark"
            onClick={handleJoin}
            disabled={joinMutation.isPending}
          >
            {joinMutation.isPending && <Loader2 className="animate-spin" />}
            {joinMutation.isPending ? "Joining..." : quest.requires_approval ? "Ask to join" : "Join"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function QuestSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 p-5">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-4 h-6 w-3/4" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-4 h-4 w-1/2" />
      <Skeleton className="mt-8 h-9 w-full" />
    </div>
  );
}

// Quest Chat Dialog Component
function QuestChatDialog({
  quest,
  isOpen,
  onClose
}: {
  quest: SideQuest;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [messageInput, setMessageInput] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; senderName: string; content: string } | null>(null);

  const { data: messagesData, fetchNextPage, hasNextPage, isFetchingNextPage } = useQuestMessages(quest.id, isOpen);
  const sendMessageMutation = useSendQuestMessage();

  // Collect all messages and sort by created_at (oldest first for chat display)
  const allMessages = (messagesData?.pages?.flatMap((page) => page.messages) || [])
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatContainerRef.current && isOpen) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [allMessages.length, isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    try {
      await sendMessageMutation.mutateAsync({
        questId: quest.id,
        content: messageInput.trim(),
        replyToId: replyTo?.id,
      });
      setMessageInput("");
      setReplyTo(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send message",
        variant: "destructive",
      });
    }
  };

  const catConfig = categoryConfig[quest.category];
  const Icon = catConfig.icon;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg md:max-w-xl lg:max-w-2xl h-[80vh] max-h-[600px] flex flex-col p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-4 py-3 border-b border-gray-200 shrink-0">
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{quest.activity}</p>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Users className="w-3 h-3" />
                <span>{quest.current_participants} participants</span>
                <span className="text-gray-500">•</span>
                <span>{categoryLabel(quest)}</span>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Messages */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4 space-y-3"
        >
          {/* Load more button */}
          {hasNextPage && (
            <div className="text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                {isFetchingNextPage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Load earlier messages"
                )}
              </Button>
            </div>
          )}

          {allMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-12 h-12 mx-auto text-gray-700 mb-3" />
                <p className="text-gray-400 text-sm">
                  No messages yet. Start the conversation!
                </p>
              </div>
            </div>
          ) : (
            allMessages.map((message) => {
              const isOwnMessage = message.sender.id === user?.id;
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-2 group",
                    isOwnMessage ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  {!isOwnMessage && (
                    <Link href={`/profile/${message.sender.id}`}>
                      <Avatar className="w-8 h-8 shrink-0">
                        <AvatarImage src={message.sender.avatar_url || undefined} />
                        <AvatarFallback className="text-xs bg-gray-100 text-gray-600">
                          {message.sender.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </Link>
                  )}
                  <div
                    className={cn(
                      "max-w-[70%] rounded-lg px-3 py-2 relative",
                      isOwnMessage
                        ? "bg-primary text-white"
                        : "bg-gray-100"
                    )}
                  >
                    {!isOwnMessage && (
                      <p className="text-xs text-gray-500 mb-0.5">
                        {message.sender.name}
                        {message.sender.id === quest.host.id && (
                          <span className="ml-1 text-primary">(Host)</span>
                        )}
                      </p>
                    )}
                    {/* Reply Preview */}
                    {message.reply_to && !message.is_deleted && (
                      <div className="mb-1.5 px-2 py-1 rounded border-l-2 border-current/40 bg-black/5 text-xs">
                        <p className="font-medium">{message.reply_to.sender.name}</p>
                        <p className="line-clamp-1 opacity-80">{message.reply_to.content}</p>
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {message.is_deleted ? (
                        <span className="italic text-gray-400">Message deleted</span>
                      ) : (
                        message.content
                      )}
                    </p>
                    <p
                      className={cn(
                        "text-xs mt-1",
                        isOwnMessage ? "text-white/80" : "text-gray-400"
                      )}
                    >
                      {timeAgo(message.created_at)}
                    </p>
                    {/* Reply button */}
                    {!message.is_deleted && (
                      <button
                        onClick={() => setReplyTo({ id: message.id, senderName: message.sender.name, content: message.content })}
                        className="absolute -top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-full bg-white/90 hover:bg-white shadow-sm border border-gray-100"
                        title="Reply"
                      >
                        <Reply className="w-3 h-3 text-gray-700" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Message Input */}
        <form
          onSubmit={handleSendMessage}
          className="p-4 border-t border-gray-200 shrink-0"
        >
          {/* Reply Preview */}
          {replyTo && (
            <div className="mb-2 flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg">
              <Reply className="w-4 h-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-primary">Replying to {replyTo.senderName}</p>
                <p className="text-xs text-gray-500 truncate">{replyTo.content}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 bg-white border-gray-100"
              disabled={sendMessageMutation.isPending}
            />
            <Button
              type="submit"
              size="icon"
              className="bg-primary hover:bg-york-red-dark"
              disabled={!messageInput.trim() || sendMessageMutation.isPending}
            >
              {sendMessageMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Quest Item Component for the sheet
function QuestSheetItem({
  quest,
  isHost,
  isPending,
  onNavigate,
  onOpenChat,
  formatTime,
}: {
  quest: SideQuest;
  isHost?: boolean;
  isPending?: boolean;
  onNavigate: () => void;
  onOpenChat: () => void;
  formatTime: (date: string) => string;
}) {
  const catConfig = categoryConfig[quest.category];
  const Icon = catConfig.icon;

  return (
    <div className={cn(cardClass, "p-3")}>
      <div className="flex items-start gap-2">
        {/* Main clickable area - navigates to quest */}
        <button
          onClick={onNavigate}
          className="flex-1 min-w-0 text-left hover:opacity-80 transition-opacity"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
              <Icon className="size-3.5 text-primary" aria-hidden />
              {categoryLabel(quest)}
            </span>
            {isHost && (
              <Badge variant="secondary" className="text-xs">
                Host
              </Badge>
            )}
            {isPending && (
              <Badge variant="secondary" className="text-xs">
                Pending
              </Badge>
            )}
          </div>
          <p className="font-medium truncate">{quest.activity}</p>
          <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatTime(quest.start_time)}
            </span>
            {!isPending && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {quest.current_participants}/{quest.max_participants}
              </span>
            )}
          </div>
        </button>

        {/* Action buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Chat button - only for hosted/joined quests, not pending */}
          {!isPending && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenChat();
              }}
              className="p-2 rounded-lg bg-gray-100 text-foreground hover:bg-gray-200 transition-colors"
              title="Open chat"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          )}
          {/* Navigate button */}
          <button
            onClick={onNavigate}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            title="View details"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MyQuestsSheet() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [chatQuest, setChatQuest] = useState<SideQuest | null>(null);

  // Fetch hosted quests
  const { data: hostedData, isLoading: loadingHosted } = useMyQuests("host");
  const hostedQuests = hostedData?.pages?.flatMap((page) => page.items) || [];

  // Fetch joined quests (accepted participant)
  const { data: joinedData, isLoading: loadingJoined } = useMyQuests("participant");
  const joinedQuests = joinedData?.pages?.flatMap((page) => page.items) || [];

  // Fetch pending requests
  const { data: pendingData, isLoading: loadingPending } = useMyQuests("pending");
  const pendingQuests = pendingData?.pages?.flatMap((page) => page.items) || [];

  const isLoading = loadingHosted || loadingJoined || loadingPending;
  const totalQuests = hostedQuests.length + joinedQuests.length + pendingQuests.length;

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const isTomorrow = d.toDateString() === new Date(now.getTime() + 86400000).toDateString();

    if (isToday) {
      return `Today, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    }
    if (isTomorrow) {
      return `Tomorrow, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    }
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleQuestNavigate = (questId: string) => {
    setIsOpen(false);
    router.push(`/quests/${questId}`);
  };

  const handleOpenChat = (quest: SideQuest) => {
    setChatQuest(quest);
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            className="shadow-none"
          >
            My quests
            {totalQuests > 0 && (
              <Badge variant="secondary" className="px-1.5 text-xs">
                {totalQuests}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle>
              My quests
            </SheetTitle>
            <SheetDescription>
              Click the chat icon to open group chat, or the arrow to view quest details.
            </SheetDescription>
          </SheetHeader>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-3 rounded-lg bg-white border border-gray-100 shadow-sm">
                  <Skeleton className="w-3/4 h-5 mb-2" />
                  <Skeleton className="w-1/2 h-4" />
                </div>
              ))}
            </div>
          ) : totalQuests === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-gray-700 mb-3" />
              <p className="text-gray-400 mb-1">No quests yet</p>
              <p className="text-sm text-gray-500">
                Create or join a quest to get started!
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Hosted Quests */}
              {hostedQuests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 mb-2 flex items-center gap-2">
                    <Crown className="w-4 h-4 text-gray-400" />
                    Hosting ({hostedQuests.length})
                  </h3>
                  <div className="space-y-2">
                    {hostedQuests.map((quest) => (
                      <QuestSheetItem
                        key={quest.id}
                        quest={quest}
                        isHost
                        onNavigate={() => handleQuestNavigate(quest.id)}
                        onOpenChat={() => handleOpenChat(quest)}
                        formatTime={formatTime}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Joined Quests */}
              {joinedQuests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 mb-2 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-gray-400" />
                    Joined ({joinedQuests.length})
                  </h3>
                  <div className="space-y-2">
                    {joinedQuests.map((quest) => (
                      <QuestSheetItem
                        key={quest.id}
                        quest={quest}
                        onNavigate={() => handleQuestNavigate(quest.id)}
                        onOpenChat={() => handleOpenChat(quest)}
                        formatTime={formatTime}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Requests */}
              {pendingQuests.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    Pending ({pendingQuests.length})
                  </h3>
                  <div className="space-y-2">
                    {pendingQuests.map((quest) => (
                      <QuestSheetItem
                        key={quest.id}
                        quest={quest}
                        isPending
                        onNavigate={() => handleQuestNavigate(quest.id)}
                        onOpenChat={() => {}}
                        formatTime={formatTime}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Chat Dialog */}
      {chatQuest && (
        <QuestChatDialog
          quest={chatQuest}
          isOpen={!!chatQuest}
          onClose={() => setChatQuest(null)}
        />
      )}
    </>
  );
}

export default function QuestsPage() {
  const [category, setCategory] = useState<QuestCategory | "all">("all");
  const [status, setStatus] = useState<QuestStatus | "all">("open");
  const [sortBy, setSortBy] = useState<"newest" | "starting_soon" | "most_spots">("starting_soon");
  const [viewMode, setViewMode] = useState<"list" | "map">("map");
  const { openCreateModal } = useUIStore();
  const { isAuthenticated } = useAuthStore();

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useQuests({
    category: category === "all" ? undefined : category,
    status: status === "all" ? undefined : status,
    sort_by: sortBy,
    per_page: 20,
  });

  // Get quests the user has joined (accepted)
  const { data: myQuestsData } = useMyQuests("participant");
  const joinedQuestIds = new Set(
    myQuestsData?.pages.flatMap((page) => page.items.map((q) => q.id)) || []
  );

  // Get quests the user has pending requests for
  const { data: pendingQuestsData } = useMyQuests("pending");
  const pendingQuestIds = new Set(
    pendingQuestsData?.pages.flatMap((page) => page.items.map((q) => q.id)) || []
  );

  const quests = data?.pages.flatMap((page) => page.items) || [];

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="Side Quests"
        description="Find a gym partner, a study group or someone to eat lunch with, all verified York students."
      />
    );
  }

  const withoutLocation = quests.filter((q) => !q.latitude || !q.longitude).length;

  return (
    <Page>
      <PageHeader title="Side Quests" description="Find people for whatever you're doing next.">
        <MyQuestsSheet />
        <Button onClick={() => openCreateModal("quest")} className="hover:bg-york-red-dark">
          <Plus />
          Start a quest
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Segmented
          label="View"
          options={[
            { value: "map", label: "Map", icon: Map },
            { value: "list", label: "List", icon: List },
          ]}
          value={viewMode}
          onChange={setViewMode}
        />
        <div className="flex gap-2 sm:ml-auto">
          <Select value={status} onValueChange={(v) => setStatus(v as QuestStatus | "all")}>
            <SelectTrigger className="h-10! shadow-none" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any status</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          {viewMode === "list" && (
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="h-10! shadow-none" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="starting_soon">Starting soon</SelectItem>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="most_spots">Most spots</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <FilterChips
        label="Filter by category"
        options={[
          { value: "all", label: "All" },
          ...Object.entries(categoryConfig).map(([value, { label }]) => ({ value, label })),
        ]}
        value={category}
        onChange={(v) => setCategory(v as QuestCategory | "all")}
        className="mb-6"
      />

      {viewMode === "map" && (
        <>
          <div className="relative h-[calc(100vh-340px)] min-h-[420px] overflow-hidden rounded-xl border border-gray-200">
            {isLoading ? (
              <div className="flex size-full items-center justify-center bg-gray-50">
                <Loader2 className="size-7 animate-spin text-primary" />
              </div>
            ) : (
              <QuestMapWrapper quests={quests} className="w-full h-full" />
            )}
          </div>
          {!isLoading && (
            <p className="mt-3 text-sm text-gray-600">
              {quests.length === 0
                ? "No quests match right now."
                : withoutLocation > 0
                ? `${withoutLocation} ${withoutLocation === 1 ? "quest has" : "quests have"} no pin on the map. Switch to List to see everything.`
                : "Select a pin to see the quest."}
            </p>
          )}
        </>
      )}

      {viewMode === "list" && (
        <>
          {!isLoading && quests.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No quests found"
              description="Try fewer filters, or start one and let people join you."
            >
              <Button onClick={() => openCreateModal("quest")} className="hover:bg-york-red-dark">
                Start a quest
              </Button>
            </EmptyState>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {isLoading
                ? [0, 1, 2].map((i) => <QuestSkeleton key={i} />)
                : quests.map((quest) => (
                    <QuestCard
                      key={quest.id}
                      quest={quest}
                      joinedQuestIds={joinedQuestIds}
                      pendingQuestIds={pendingQuestIds}
                    />
                  ))}
            </div>
          )}
          <LoadMore show={hasNextPage} loading={isFetchingNextPage} onClick={() => fetchNextPage()} />
        </>
      )}
    </Page>
  );
}
