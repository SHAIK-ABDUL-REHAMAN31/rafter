"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  BellIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  CompassIcon,
  CrownIcon,
  FolderKanbanIcon,
  HomeIcon,
  MessageSquareIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  StoreIcon,
  UserIcon,
  UsersIcon,
} from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const SIDEBAR_ITEMS = [
  { href: "/home", label: "Home", icon: HomeIcon },
  { href: "/explore", label: "Explore", icon: CompassIcon },
  { href: "/jobs", label: "Jobs", icon: BriefcaseIcon },
  { href: "/learn", label: "Learn", icon: BookOpenIcon },
  { href: "/connect", label: "Connect", icon: UsersIcon },
  { href: "/communities", label: "Communities", icon: UsersIcon },
  { href: "/events", label: "Events", icon: CalendarIcon },
  { href: "/marketplace", label: "Marketplace", icon: StoreIcon },
  { href: "/projects", label: "Projects", icon: FolderKanbanIcon },
  { href: "/messages", label: "Messages", icon: MessageSquareIcon },
  { href: "/notifications", label: "Notifications", icon: BellIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, notifications, addPost } = useRafterDemo();
  const [createOpen, setCreateOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const unreadNotifications = notifications.filter((n) => n.unread).length;

  function handleQuickSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  function handleCreatePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!postTitle.trim()) return;
    addPost("web-developers", "Web Developers", postTitle.trim(), postBody.trim() || "Shared from RAFTER.");
    setPostTitle("");
    setPostBody("");
    setCreateOpen(false);
    router.push("/communities/web-developers");
  }

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#171A18]">
      <div className="mx-auto flex max-w-[1400px]">
        {/* Persistent Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-[#E5E9E6] bg-white px-4 py-5 lg:flex">
          <div className="flex flex-col gap-5 overflow-y-auto pr-1">
            <div className="flex items-center justify-between px-2">
              <Link href="/home" aria-label="RAFTER Home" className="inline-flex items-center">
                <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
              </Link>
              <span className="rounded-full bg-[#F0FBD9] px-2.5 py-0.5 text-[11px] font-semibold text-[#171A18]">
                Beta
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B7F34A] px-4 py-2.5 text-sm font-semibold text-[#171A18] shadow-xs transition-colors hover:bg-[#A5E83A]"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Create Post</span>
            </button>

            <nav aria-label="Main navigation" className="flex flex-col gap-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#171A18] text-white"
                        : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 ${active ? "text-[#B7F34A]" : ""}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.href === "/notifications" && unreadNotifications > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          active ? "bg-[#B7F34A] text-[#171A18]" : "bg-[#F0FBD9] text-[#171A18]"
                        }`}
                      >
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Premium Upgrade Card */}
          <div className="mt-4 rounded-2xl bg-[#141715] p-4 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B7F34A]">
              <CrownIcon className="h-4 w-4" />
              <span>{user.isPremium ? "RAFTER Premium Active" : "Go Premium"}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/70">
              {user.isPremium
                ? "Exclusive jobs, ad-free feed & pro badges unlocked."
                : "Unlock exclusive opportunities & premium communities."}
            </p>
            <Link
              href="/premium"
              className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#B7F34A] px-3 py-2 text-xs font-semibold text-[#171A18] hover:bg-[#A5E83A]"
            >
              {user.isPremium ? "Manage Plan" : "Upgrade"}
            </Link>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col pb-24 lg:pb-10">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 border-b border-[#E5E9E6]/90 bg-[#F7F8F7]/90 backdrop-blur-md">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-3 lg:hidden">
                <Link href="/home" aria-label="RAFTER Home">
                  <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
                </Link>
              </div>

              <form onSubmit={handleQuickSearch} className="hidden flex-1 max-w-md sm:block">
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search jobs, courses, communities..."
                    aria-label="Global search"
                    className="w-full rounded-full border border-[#E5E9E6] bg-white py-2 pl-10 pr-4 text-sm text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
                  />
                </div>
              </form>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/search"
                  aria-label="Search"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E9E6] bg-white text-[#171A18] hover:bg-[#EEF1EF] sm:hidden"
                >
                  <SearchIcon className="h-4 w-4" />
                </Link>

                <Link
                  href="/messages"
                  aria-label="Messages"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E9E6] bg-white text-[#171A18] hover:bg-[#EEF1EF]"
                >
                  <MessageSquareIcon className="h-4 w-4" />
                </Link>

                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E9E6] bg-white text-[#171A18] hover:bg-[#EEF1EF]"
                >
                  <BellIcon className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#B7F34A] ring-2 ring-white" />
                  )}
                </Link>

                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E5E9E6] bg-white py-1 pl-1 pr-3 transition-colors hover:bg-[#EEF1EF]"
                >
                  <UserAvatar name={user.name} size="xs" tone="ink" />
                  <span className="hidden text-[13px] font-semibold text-[#171A18] sm:inline">
                    {user.name}
                  </span>
                </Link>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 sm:px-6">{children}</main>
        </div>
      </div>

      {/* Mobile Bottom Navigation (matches reference board: Home, Explore, Create +, Notifications, Profile) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E9E6] bg-white/95 px-3 py-2 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          <Link
            href="/home"
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              pathname === "/home" ? "text-[#171A18]" : "text-[#747C76]"
            }`}
          >
            <HomeIcon className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href="/explore"
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              pathname === "/explore" ? "text-[#171A18]" : "text-[#747C76]"
            }`}
          >
            <CompassIcon className="h-5 w-5" />
            <span>Explore</span>
          </Link>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label="Create"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#171A18] text-[#B7F34A] shadow-md transition-transform active:scale-95"
          >
            <PlusIcon className="h-5 w-5" />
          </button>

          <Link
            href="/notifications"
            className={`relative flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              pathname === "/notifications" ? "text-[#171A18]" : "text-[#747C76]"
            }`}
          >
            <BellIcon className="h-5 w-5" />
            <span>Alerts</span>
            {unreadNotifications > 0 && (
              <span className="absolute right-2 top-1 h-2 w-2 rounded-full bg-[#B7F34A]" />
            )}
          </Link>

          <Link
            href="/profile"
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              pathname === "/profile" ? "text-[#171A18]" : "text-[#747C76]"
            }`}
          >
            <UserAvatar name={user.name} size="xs" tone="ink" className="h-5 w-5 text-[10px]" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>

      {/* Quick Create Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create community post"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171A18]/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-[28px] border border-[#E5E9E6] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserAvatar name={user.name} size="sm" tone="ink" />
                <div>
                  <h2 className="text-lg font-semibold text-[#171A18]">Share with Rafter</h2>
                  <p className="text-xs text-[#747C76]">Posting to Web Developers</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full px-3 py-1 text-xs font-semibold text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="mt-5 flex flex-col gap-3.5">
              <div>
                <label htmlFor="quick-post-title" className="mb-1 block text-xs font-semibold">
                  Headline
                </label>
                <input
                  id="quick-post-title"
                  type="text"
                  required
                  placeholder="What are you building or asking?"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
                />
              </div>
              <div>
                <label htmlFor="quick-post-body" className="mb-1 block text-xs font-semibold">
                  Details
                </label>
                <textarea
                  id="quick-post-body"
                  rows={3}
                  placeholder="Share context, resources, or collaboration details..."
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
                />
              </div>
              <button
                type="submit"
                className="mt-1 inline-flex w-full items-center justify-center rounded-full bg-[#B7F34A] px-5 py-3 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
              >
                Publish Post
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
