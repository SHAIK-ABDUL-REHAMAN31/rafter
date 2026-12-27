"use client";

import Link from "next/link";
import { useState } from "react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const NOTIF_TABS = ["All", "Messages", "Activity", "System"] as const;

export default function NotificationsPage() {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useRafterDemo();
  const [tab, setTab] = useState<(typeof NOTIF_TABS)[number]>("All");

  const filtered = notifications.filter((n) => tab === "All" || n.tab === tab);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Stay updated on job matches, community activity, and live events.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="rounded-full border border-[#E5E9E6] bg-white px-4 py-2 text-xs font-semibold text-[#171A18] hover:bg-[#EEF1EF]"
        >
          Mark all as read
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {NOTIF_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
              tab === t
                ? "bg-[#171A18] text-white"
                : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2.5">
        {filtered.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => markNotificationRead(item.id)}
            className={`flex items-start justify-between gap-4 rounded-[22px] border p-4 transition-colors ${
              item.unread
                ? "border-[#DCEFB4] bg-[#F0FBD9]/45"
                : "border-[#E5E9E6] bg-white hover:bg-[#F7F8F7]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <UserAvatar name={item.avatarName} size="sm" tone="ink" />
              <div>
                <p className="text-sm font-semibold text-[#171A18]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#747C76]">{item.subtitle}</p>
                <p className="mt-1 text-[11px] font-medium text-[#747C76]">{item.timeAgo}</p>
              </div>
            </div>

            {item.unread && (
              <span
                aria-label="Unread"
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#279A54]"
              />
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
