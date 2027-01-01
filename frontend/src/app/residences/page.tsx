"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  ArrowLeft,
  Loader2,
  Building2,
  LogOut,
  GraduationCap,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { cardClass, Page, PageHeader, Segmented, SignInPrompt } from "@/components/page";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/services/api";
import { useAuthStore } from "@/stores/auth";
import { useUser } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ChatInput } from "@/components/chat/ChatInput";
import { ChatMessage } from "@/components/chat/ChatMessage";
import type { Residence, ResidenceChannel, ResidenceMessage, ResidenceParticipant } from "@/types";

type ViewMode = "browse" | "chat";

export default function ResidencesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { data: user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<ViewMode>("browse");
  const [selectedResidence, setSelectedResidence] = useState<Residence | null>(null);
  const [selectedChannel, setSelectedChannel] = useState<ResidenceChannel | null>(null);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [previewResidence, setPreviewResidence] = useState<Residence | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: string; authorName: string; content: string | null } | null>(null);
  const [showParticipants, setShowParticipants] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: residenceList, isLoading: listLoading } = useQuery({
    queryKey: ["residences", "list"],
    queryFn: () => api.residences.list(),
  });

  const { data: myResidences, isLoading: myResidencesLoading } = useQuery({
    queryKey: ["residences", "my"],
    queryFn: () => api.residences.getMyResidences(),
    enabled: isAuthenticated,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["residences", "messages", selectedChannel?.id],
    queryFn: () => api.residences.getMessages(selectedChannel!.id),
    enabled: !!selectedChannel,
    refetchInterval: 5000,
  });

  const { data: participantsData, isLoading: participantsLoading } = useQuery({
    queryKey: ["residences", selectedResidence?.id, "participants"],
    queryFn: () => api.residences.getParticipants(selectedResidence!.id),
    enabled: !!selectedResidence && showParticipants,
  });

  const joinMutation = useMutation({
    mutationFn: (residenceId: string) => api.residences.join(residenceId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["residences", "my"] });
      queryClient.invalidateQueries({ queryKey: ["residences", "list"] });
      setSelectedResidence(data.residence);
      setSelectedChannel(data.channel);
      setViewMode("chat");
      toast({ title: "Joined!", description: `Welcome to ${data.residence.name}` });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to join", description: error.message, variant: "destructive" });
    },
  });

  const leaveMutation = useMutation({
    mutationFn: (residenceId: string) => api.residences.leave(residenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["residences", "my"] });
      queryClient.invalidateQueries({ queryKey: ["residences", "list"] });
      setViewMode("browse");
      setSelectedResidence(null);
      setSelectedChannel(null);
      toast({ title: "Left residence" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to leave", description: error.message, variant: "destructive" });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: ({
      channelId,
      message,
      imageUrl,
      replyToId,
    }: {
      channelId: string;
      message?: string;
      imageUrl?: string;
      replyToId?: string;
    }) => api.residences.sendMessage(channelId, message, imageUrl, replyToId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["residences", "messages", selectedChannel?.id] });
      setReplyTo(null);
    },
    onError: (error: Error) => {
      toast({ title: "Failed to send", description: error.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.messages]);

  useEffect(() => {
    if (messages && selectedResidence) {
      const timeout = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["residences", "my"] });
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [selectedChannel?.id, messages, selectedResidence, queryClient]);

  const isResidenceMember = (residenceId: string) =>
    myResidences?.residences.some((m) => m.residence.id === residenceId);

  const handleResidenceClick = (residence: Residence) => {
    if (!isAuthenticated) {
      toast({ title: "Sign in required", description: "Please sign in to join residences", variant: "destructive" });
      return;
    }
    if (isResidenceMember(residence.id)) {
      const membership = myResidences?.residences.find((m) => m.residence.id === residence.id);
      setSelectedResidence(residence);
      setSelectedChannel(membership?.channel ?? null);
      setViewMode("chat");
    } else {
      setPreviewResidence(residence);
      setShowJoinDialog(true);
    }
  };

  const handleJoin = () => {
    if (previewResidence) {
      joinMutation.mutate(previewResidence.id);
      setShowJoinDialog(false);
      setPreviewResidence(null);
    }
  };

  const handleSendMessage = async (message: string | null, imageUrl: string | null, replyToId?: string) => {
    if (!selectedChannel) return;
    await sendMessageMutation.mutateAsync({
      channelId: selectedChannel.id,
      message: message || undefined,
      imageUrl: imageUrl || undefined,
      replyToId,
    });
  };

  const handleReply = (messageId: string, authorName: string, content: string | null) => {
    setReplyTo({ id: messageId, authorName, content });
  };

  const handleScrollToMessage = (messageId: string) => {
    const element = document.getElementById(`message-${messageId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("bg-gray-100");
      setTimeout(() => element.classList.remove("bg-gray-100"), 2000);
    }
  };

  const renderBrowseView = () => (
    <div className="space-y-6">
      {/* My residences */}
      {isAuthenticated && myResidences && myResidences.residences.length > 0 && (
        <div className="p-4 rounded-xl bg-white border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-3">My residences</h3>
          <div className="flex flex-wrap gap-2">
            {myResidences.residences.map((membership) => (
              <motion.div
                key={membership.residence.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedResidence(membership.residence);
                  setSelectedChannel(membership.channel);
                  setViewMode("chat");
                }}
                className="relative px-3 py-2 rounded-lg bg-gray-100 border border-gray-200 cursor-pointer"
              >
                <span className="text-sm text-primary">{membership.residence.name}</span>
                {membership.unread_count > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-primary rounded-full">
                    {membership.unread_count > 99 ? "99+" : membership.unread_count}
                  </span>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Residence List */}
      {listLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...(residenceList?.keele ?? []), ...(residenceList?.glendon ?? [])].map((residence) => {
            const joined = isResidenceMember(residence.id);
            return (
              <motion.div
                key={residence.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleResidenceClick(residence)}
                className={cn(cardClass, "flex cursor-pointer items-center justify-between p-4")}
              >
                <div className="flex items-center gap-3">
                  <Building2 className="size-5 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
                  <div>
                    <p className="font-medium">{residence.name}</p>
                    <div className="flex items-center gap-1 mt-0.5 text-gray-400">
                      <Users className="w-3 h-3" />
                      <span className="text-xs">{residence.member_count} members</span>
                    </div>
                  </div>
                </div>
                {joined && (
                  <span className="text-sm font-medium text-gray-600">Joined</span>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderChatView = () => (
    <div className="flex flex-col h-[calc(100dvh-13rem)] md:h-[calc(100dvh-9.5rem)] min-h-[420px] overflow-hidden rounded-xl border border-gray-200">
      {/* Chat Header */}
      <div className="flex items-center gap-3 p-4 bg-gray-50 border-b border-gray-200">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setViewMode("browse");
            setSelectedResidence(null);
            setSelectedChannel(null);
            setShowParticipants(false);
            queryClient.invalidateQueries({ queryKey: ["residences", "my"] });
          }}
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            <span className="font-medium text-sm">{selectedResidence?.name}</span>
            {showParticipants && (
              <>
                <span className="text-gray-400">/</span>
                <Users className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-500">Participants</span>
              </>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{selectedResidence?.campus} Campus</p>
        </div>

        {/* Participants button */}
        <Button
          variant="ghost"
          size="sm"
          className={cn(showParticipants ? "text-primary" : "text-gray-500")}
          onClick={() => setShowParticipants((v) => !v)}
        >
          <Users className="w-4 h-4" />
        </Button>

        {/* Leave button */}
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => selectedResidence && leaveMutation.mutate(selectedResidence.id)}
        >
          <LogOut className="w-4 h-4" />
        </Button>
      </div>

      {/* Content area */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Participants Panel */}
        {showParticipants && (
          <ScrollArea className="flex-1 min-h-0 p-4">
            {participantsLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                    <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
                    <Skeleton className="h-4 flex-1" />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <p className="text-xs text-gray-400 mb-3">
                  {participantsData?.total ?? 0} residents
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {participantsData?.participants.map((p: ResidenceParticipant) => (
                    <Link
                      key={p.id}
                      href={`/profile/${p.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 hover:border-gray-200 transition-colors"
                    >
                      <Avatar className="w-10 h-10 flex-shrink-0">
                        <AvatarImage src={p.avatar_url ?? undefined} />
                        <AvatarFallback className="text-xs bg-gray-100 text-gray-700">
                          {p.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-gray-700 truncate">{p.name}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </ScrollArea>
        )}

        {/* Messages + Input */}
        {!showParticipants && (
          <>
            <ScrollArea className="flex-1 min-h-0 p-4">
              {messagesLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="w-24 h-4" />
                        <Skeleton className="w-48 h-4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : !messages?.messages?.length ? (
                <div className="py-8 px-4">
                  <div className="max-w-lg mx-auto text-center">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center mb-4">
                      <Building2 className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-1">{selectedResidence?.name}</h2>
                    <p className="text-gray-500 text-sm mb-6">{selectedResidence?.campus} Campus</p>
                    <div className="p-4 rounded-xl bg-white border border-gray-200 text-left">
                      <p className="text-sm text-gray-500">
                        This is the general chat for your residence. Say hi to your neighbours!
                      </p>
                    </div>
                    <p className="text-gray-400 text-sm mt-6">Be the first to start the conversation!</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages?.messages.map((msg: ResidenceMessage) => (
                    <ChatMessage
                      key={msg.id}
                      id={msg.id}
                      message={msg.message}
                      imageUrl={msg.image_url}
                      authorName={msg.author.name}
                      authorAvatarUrl={msg.author.avatar_url}
                      authorId={msg.author.id}
                      currentUserId={user?.id}
                      timestamp={msg.created_at}
                      replyTo={msg.reply_to}
                      onReply={handleReply}
                      onScrollToMessage={handleScrollToMessage}
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </ScrollArea>

            {selectedChannel && (
              <div className="p-4 border-t border-gray-200">
                <ChatInput
                  placeholder="Message your neighbours..."
                  maxLength={500}
                  onSend={handleSendMessage}
                  getUploadUrl={api.residences.getChatImageUploadUrl}
                  disabled={sendMessageMutation.isPending}
                  replyTo={replyTo}
                  onCancelReply={() => setReplyTo(null)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  if (!isAuthenticated) {
    return (
      <SignInPrompt
        title="Link Up"
        description="Meet the people in your building before you share an elevator."
      />
    );
  }

  return (
    <Page>
      {viewMode === "browse" && (
        <PageHeader title="Link Up" description="Chat rooms for your courses and your residence." />
      )}

      {/* Tab Switcher */}
      {viewMode === "browse" && (
        <div className="mb-6">
          <Segmented
            label="Kind of chat room"
            options={[
              { value: "courses", label: "Courses", href: "/courses" },
              { value: "residences", label: "Residences", href: "/residences" },
            ]}
            value="residences"
          />
        </div>
      )}

      {/* Main Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={viewMode}
          initial={{ opacity: 0, x: viewMode === "chat" ? 20 : -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: viewMode === "chat" ? -20 : 20 }}
          transition={{ duration: 0.2 }}
        >
          {viewMode === "browse" ? renderBrowseView() : renderChatView()}
        </motion.div>
      </AnimatePresence>

      {/* Join Dialog */}
      <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Join residence chat
            </DialogTitle>
            <DialogDescription>
              Join the general chat room for this residence to connect with your neighbours.
            </DialogDescription>
          </DialogHeader>

          {previewResidence && (
            <div className="py-4">
              <div className="p-4 rounded-xl bg-white border border-gray-200">
                <p className="font-medium">{previewResidence.name}</p>
                <p className="text-sm text-gray-500 mt-1">{previewResidence.campus} Campus</p>
                <div className="flex items-center gap-1 mt-2 text-gray-400">
                  <Users className="w-3 h-3" />
                  <span className="text-xs">{previewResidence.member_count} members</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowJoinDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleJoin}
              disabled={joinMutation.isPending}
              className="bg-primary hover:bg-york-red-dark text-white"
            >
              {joinMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Building2 className="w-4 h-4 mr-2" />
              )}
              Join chat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
