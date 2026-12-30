"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DesktopTopBar } from "@/components/social/desktop-top-bar";
import { DiscoverySidebar } from "@/components/social/discovery-sidebar";
import { LeftSidebar } from "@/components/social/left-sidebar";
import { MobileBottomNavigation } from "@/components/social/mobile-bottom-navigation";
import { MobileHeader } from "@/components/social/mobile-header";
import { PostComposer } from "@/components/social/post-composer";
import { PlusIcon, XIcon } from "@/components/ui/platform-icons";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  const isFeedRoute = pathname === "/home";

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-[#171A18]">
      {/* Full-width edge-to-edge 3-column workspace — zero wasted left grey strip */}
      <div className="flex w-full">
        <div className="hidden lg:block lg:w-[208px] lg:shrink-0 xl:w-[224px]">
          <LeftSidebar onOpenCompose={() => setCreateOpen(true)} />
        </div>

        {/* Columns 2 + 3 under unified sticky top bar */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col pb-[72px] lg:pb-0">
          <MobileHeader />
          <DesktopTopBar />

          {isFeedRoute ? (
            <div className="flex min-w-0 flex-1 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_360px]">
              {/* 2nd Column — Main Feed */}
              <main className="min-h-screen w-full min-w-0 border-[#E5E9E6] bg-white lg:border-r">
                {children}
              </main>

              {/* 3rd Column — Discovery Sidebar */}
              <DiscoverySidebar />
            </div>
          ) : (
            <main className="min-h-screen w-full min-w-0 flex-1 bg-[#F7F8F7] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
              {children}
            </main>
          )}
        </div>
      </div>

      {/* Mobile Floating Compose Button on Feed */}
      {isFeedRoute && (
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="Create post"
          className="fixed bottom-[72px] right-4 z-20 inline-flex h-12 w-12 items-center justify-center rounded-none border border-[#A5E83A] bg-[#B7F34A] text-[#171A18] shadow-[0_4px_16px_rgba(23,26,24,0.12)] transition-[background-color,transform] duration-100 active:scale-[0.97] lg:hidden"
        >
          <PlusIcon className="h-5 w-5" />
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <MobileBottomNavigation />

      {/* Compose Post Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create post"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCreateOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[rgba(20,23,21,0.45)] p-4 pt-16 sm:pt-24"
        >
          <div className="w-full max-w-[600px] overflow-hidden rounded-none border border-[#E5E9E6] bg-white shadow-[0_12px_32px_rgba(23,26,24,0.14)]">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] px-5 py-3.5">
              <h2 className="text-[16px] font-semibold text-[#171A18]">Create post</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close composer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-none text-[#747C76] transition-[background-color,color] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18]"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <PostComposer compact onPublished={() => setCreateOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
