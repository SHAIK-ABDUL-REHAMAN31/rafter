"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand-logo";
import { BellIcon, SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export function MobileHeader() {
  const { user, notifications } = useRafterDemo();
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[#E5E9E6] bg-white px-4 lg:hidden">
      <Link href="/home" aria-label="RAFTER Home" className="inline-flex items-center">
        <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
      </Link>

      <div className="flex items-center gap-1.5">
        <Link
          href="/search"
          aria-label="Search Rafter"
          className="inline-flex h-9 w-9 items-center justify-center rounded-none text-[#171A18] transition-[background-color] duration-150 hover:bg-[#EEF1EF] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <SearchIcon className="h-[18px] w-[18px]" />
        </Link>

        <Link
          href="/notifications"
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-none text-[#171A18] transition-[background-color] duration-150 hover:bg-[#EEF1EF] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <BellIcon className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#B7F34A] ring-2 ring-white"
            />
          )}
        </Link>

        <Link
          href="/profile"
          aria-label="Your profile"
          className="ml-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <UserAvatar name={user.name} size="xs" tone="ink" className="h-7 w-7 text-[12px]" />
        </Link>
      </div>
    </header>
  );
}
