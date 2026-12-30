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
    <div className="mx-auto flex max-w-[880px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">
            Notifications
          </h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Updates on jobs, posts, connections, and events.
          </p>
        </div>

        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="h-9 rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
        >
          Mark all as read
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {NOTIF_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`h-8 shrink-0 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
              tab === t
                ? "border-[#171A18] bg-[#171A18] text-white"
                : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        {filtered.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => markNotificationRead(item.id)}
            className={`flex items-start justify-between gap-4 p-4 transition-[background-color] duration-150 ${
              item.unread ? "bg-[#F0FBD9] hover:bg-[#E7F6C4]" : "bg-white hover:bg-[#F7F8F7]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <UserAvatar name={item.avatarName} size="sm" tone="ink" />
              <div>
                <p className="text-[14px] font-semibold text-[#171A18]">{item.title}</p>
                <p className="mt-0.5 text-[13px] font-normal text-[#58605A]">{item.subtitle}</p>
                <p className="mt-1 text-[12px] font-normal text-[#747C76] tabular-nums">
                  {item.timeAgo}
                </p>
              </div>
            </div>

            {item.unread && (
              <span
                aria-label="Unread"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-none bg-[#279A54]"
              />
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
