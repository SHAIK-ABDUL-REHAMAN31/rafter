"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  CompassIcon,
  FolderKanbanIcon,
  HomeIcon,
  PlusIcon,
  SettingsIcon,
  StoreIcon,
  UsersIcon,
} from "@/components/ui/platform-icons";

const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: HomeIcon },
  { href: "/explore", label: "Explore", icon: CompassIcon },
  { href: "/jobs", label: "Jobs", icon: BriefcaseIcon },
  { href: "/learn", label: "Learn", icon: BookOpenIcon },
  { href: "/connect", label: "Connect", icon: UsersIcon },
  { href: "/communities", label: "Communities", icon: UsersIcon },
  { href: "/events", label: "Events", icon: CalendarIcon },
  { href: "/marketplace", label: "Marketplace", icon: StoreIcon },
  { href: "/projects", label: "Projects", icon: FolderKanbanIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

interface LeftSidebarProps {
  onOpenCompose: () => void;
}

export function LeftSidebar({ onOpenCompose }: LeftSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-full min-w-0 flex-col border-r border-[#E5E9E6] bg-white px-3 py-3 lg:flex">
      {/* Larger proportional Rafter wordmark */}
      <div className="mb-3 flex h-[48px] items-center px-2">
        <Link href="/home" aria-label="RAFTER Home" className="inline-flex items-center">
          <BrandLogo variant="wordmark" className="h-11 w-auto" priority />
        </Link>
      </div>

      <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex h-10 items-center justify-between rounded-none px-3 text-[15px] font-normal transition-[background-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#171A18] ${
                active
                  ? "bg-[#171A18] text-white"
                  : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 transition-[color,transform] duration-150 ${
                    active ? "scale-105 text-[#B7F34A]" : "group-hover:translate-x-[2px]"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {active && (
                <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-none bg-[#B7F34A]" />
              )}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenCompose}
          className="mt-4 inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-none bg-[#B7F34A] px-3 text-[15px] font-normal text-[#171A18] transition-[background-color,transform] duration-150 hover:bg-[#A5E83A] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171A18]"
        >
          <PlusIcon className="h-[18px] w-[18px] shrink-0" />
          <span>Post</span>
        </button>
      </nav>
    </aside>
  );
}
