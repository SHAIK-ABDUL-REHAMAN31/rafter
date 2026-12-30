"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseIcon,
  CompassIcon,
  HomeIcon,
  MessageSquareIcon,
  UsersIcon,
} from "@/components/ui/platform-icons";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const MOBILE_TABS = [
  { href: "/home", label: "Home", icon: HomeIcon },
  { href: "/explore", label: "Explore", icon: CompassIcon },
  { href: "/jobs", label: "Jobs", icon: BriefcaseIcon },
  { href: "/communities", label: "Communities", icon: UsersIcon },
  { href: "/messages", label: "Messages", icon: MessageSquareIcon },
];

export function MobileBottomNavigation() {
  const pathname = usePathname();
  const { conversations } = useRafterDemo();
  const unreadMessages = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5E9E6] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="grid h-[56px] grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const showDot = tab.href === "/messages" && unreadMessages > 0;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[12px] font-normal transition-[color,background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#171A18] ${
                active ? "bg-[#F0FBD9] text-[#171A18]" : "text-[#747C76]"
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className="h-[19px] w-[19px]" />
                {showDot && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-0.5 h-2 w-2 rounded-none bg-[#B7F34A]"
                  />
                )}
              </span>
              <span className="truncate leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
