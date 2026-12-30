"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BellIcon,
  LogOutIcon,
  MessageSquareIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { rafterApi, type UnifiedSearchResultDto } from "@/lib/api";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const RECENT_SEARCHES_KEY = "rafter_recent_searches";

export function DesktopTopBar() {
  const router = useRouter();
  const { user, notifications, conversations } = useRafterDemo();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickResults, setQuickResults] = useState<UnifiedSearchResultDto | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const unreadNotifications = notifications.filter((n) => n.unread).length;
  const unreadMessages = conversations.reduce((sum, c) => sum + c.unread, 0);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      rafterApi.search
        .query(trimmed, "all", 4, controller.signal)
        .then((res) => setQuickResults(res.data))
        .catch(() => {});
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  function saveRecentSearch(term: string) {
    try {
      const stored = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]") as string[];
      const next = [term, ...stored.filter((t) => t !== term)].slice(0, 5);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      setRecentSearches(next);
    } catch {
      // Ignore storage failures
    }
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) saveRecentSearch(trimmed);
    setSearchOpen(false);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  return (
    <header className="sticky top-0 z-30 hidden h-[60px] items-center justify-between gap-4 border-b border-[#E5E9E6] bg-white px-5 lg:flex">
      <div ref={searchRef} className="relative w-full max-w-[460px]">
        <form onSubmit={handleSearch} role="search">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#747C76]" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onFocus={() => {
                setSearchOpen(true);
                try {
                  const stored = JSON.parse(
                    localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]",
                  ) as string[];
                  setRecentSearches(Array.isArray(stored) ? stored : []);
                } catch {
                  setRecentSearches([]);
                }
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) setQuickResults(null);
              }}
              placeholder="Search Rafter... (Ctrl+K)"
              aria-label="Search Rafter"
              className="h-10 w-full rounded-none border border-[#DCE2DE] bg-[#F7F8F7] pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] transition-[background-color,border-color] duration-150 focus:border-[#171A18] focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        {searchOpen && (query.trim() || recentSearches.length > 0) && (
          <div className="absolute left-0 right-0 top-11 z-40 rounded-none border border-[#E5E9E6] bg-white">
            {!query.trim() ? (
              <div className="p-2">
                <div className="flex items-center justify-between px-2 py-1 text-[12px] text-[#58605A]">
                  <span>Recent searches</span>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(RECENT_SEARCHES_KEY);
                      setRecentSearches([]);
                    }}
                    className="hover:text-[#171A18]"
                  >
                    Clear
                  </button>
                </div>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      setSearchOpen(false);
                      router.push(`/search?q=${encodeURIComponent(term)}`);
                    }}
                    className="block w-full px-2 py-2 text-left text-[13px] text-[#171A18] hover:bg-[#F7F8F7]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[#E5E9E6]">
                {quickResults?.people.slice(0, 3).map((p) => (
                  <Link
                    key={p.id}
                    href={`/profile/${p.username}`}
                    onClick={() => setSearchOpen(false)}
                    className="block px-3 py-2 text-[13px] hover:bg-[#F7F8F7]"
                  >
                    <span className="font-semibold text-[#171A18]">{p.displayName}</span>{" "}
                    <span className="text-[#58605A]">@{p.username}</span>
                  </Link>
                ))}
                {quickResults?.jobs.slice(0, 2).map((j) => (
                  <Link
                    key={j.id}
                    href={`/jobs/${j.id}`}
                    onClick={() => setSearchOpen(false)}
                    className="block px-3 py-2 text-[13px] hover:bg-[#F7F8F7]"
                  >
                    <span className="font-semibold text-[#171A18]">{j.title}</span>{" "}
                    <span className="text-[#58605A]">· {j.companyName}</span>
                  </Link>
                ))}
                <Link
                  href={`/search?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => {
                    saveRecentSearch(query.trim());
                    setSearchOpen(false);
                  }}
                  className="block bg-[#F7F8F7] px-3 py-2 text-[12px] text-[#171A18] hover:bg-[#F0FBD9]"
                >
                  View all results for &ldquo;{query.trim()}&rdquo;
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/messages"
          aria-label={unreadMessages > 0 ? `Messages (${unreadMessages} unread)` : "Messages"}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-none text-[#58605A] transition-[background-color,color,transform] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <MessageSquareIcon className="h-[19px] w-[19px]" />
          {unreadMessages > 0 && (
            <span className="absolute right-0.5 top-0.5 inline-flex min-w-[16px] items-center justify-center rounded-none bg-[#B7F34A] px-1 py-0.5 text-[12px] font-normal leading-none text-[#171A18] tabular-nums">
              {unreadMessages}
            </span>
          )}
        </Link>

        <Link
          href="/notifications"
          aria-label={
            unreadNotifications > 0
              ? `Notifications (${unreadNotifications} unread)`
              : "Notifications"
          }
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-none text-[#58605A] transition-[background-color,color,transform] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <BellIcon className="h-[19px] w-[19px]" />
          {unreadNotifications > 0 && (
            <span className="absolute right-0.5 top-0.5 inline-flex min-w-[16px] items-center justify-center rounded-none bg-[#B7F34A] px-1 py-0.5 text-[12px] font-normal leading-none text-[#171A18] tabular-nums">
              {unreadNotifications}
            </span>
          )}
        </Link>

        <div ref={profileRef} className="relative ml-1 border-l border-[#E5E9E6] pl-3">
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-label="Account menu"
            className="flex items-center gap-2.5 rounded-none px-2 py-1 text-left transition-[background-color,transform] duration-150 hover:bg-[#EEF1EF] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#171A18]"
          >
            <UserAvatar name={user.name} size="sm" tone="ink" className="h-8 w-8 text-[13px]" />
            <span className="hidden max-w-[160px] truncate text-[14px] font-semibold text-[#171A18] xl:block">
              {user.name}
            </span>
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 top-12 z-40 w-56 rounded-none border border-[#E5E9E6] bg-white p-1.5 shadow-[0_4px_16px_rgba(23,26,24,0.08)]"
            >
              <div className="border-b border-[#E5E9E6] px-2.5 py-2">
                <p className="truncate text-[14px] font-semibold text-[#171A18]">{user.name}</p>
                <p className="truncate text-[12px] font-normal text-[#747C76]">{user.handle}</p>
              </div>
              <div className="pt-1">
                <Link
                  href="/profile"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-none px-2.5 py-2 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-100 hover:bg-[#EEF1EF]"
                >
                  <UserIcon className="h-4 w-4 text-[#58605A]" />
                  <span>Profile</span>
                </Link>
                <Link
                  href="/settings"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-none px-2.5 py-2 text-[14px] font-normal text-[#171A18] transition-[background-color] duration-100 hover:bg-[#EEF1EF]"
                >
                  <SettingsIcon className="h-4 w-4 text-[#58605A]" />
                  <span>Settings</span>
                </Link>
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    role="menuitem"
                    className="flex w-full items-center gap-2.5 rounded-none px-2.5 py-2 text-left text-[14px] font-normal text-[#D95757] transition-[background-color] duration-100 hover:bg-[#FFEFE8]"
                  >
                    <LogOutIcon className="h-4 w-4" />
                    <span>Sign out</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
