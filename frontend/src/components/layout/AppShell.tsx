"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { CreateQuestModal } from "@/components/CreateQuestModal";
import { CreateModal } from "@/components/modals/CreateModal";
import { ProfileCompletionGuard } from "@/components/ProfileCompletionGuard";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";
import { isIgnitePath } from "@/lib/sandbox";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStore();
  const isAuthPage = pathname.startsWith("/auth");
  const isLandingPage = pathname === "/";
  // These pages run their opening picture up under the header
  const isFullBleed = isLandingPage || pathname === "/campus";

  // AI Ignite has its own layout and none of the YorkPulse chrome or guards
  if (isIgnitePath(pathname)) return <>{children}</>;

  return (
    <ProfileCompletionGuard>
      <div className="yp-shell min-h-screen flex flex-col">
        {!isAuthPage && <Header />}
        <main
          className={cn(
            "flex-1",
            !isAuthPage && !isFullBleed && "pt-16",
            !isAuthPage && isAuthenticated && "pb-20 md:pb-0"
          )}
        >
          {children}
        </main>
        {!isAuthPage && <BottomNav />}
        {!isAuthPage && !isFullBleed && <FloatingActionButton />}

        {/* Global Modals */}
        <CreateModal />
        <CreateQuestModal />

      </div>
    </ProfileCompletionGuard>
  );
}
