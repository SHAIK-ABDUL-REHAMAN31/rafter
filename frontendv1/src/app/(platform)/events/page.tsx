"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CalendarIcon, SearchIcon } from "@/components/ui/platform-icons";
import { rafterApi, type EventDto } from "@/lib/api";
import { DEMO_EVENTS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const EVENT_FILTERS = ["All", "Online", "Offline"] as const;

export default function EventsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof EVENT_FILTERS)[number]>("All");
  const [remoteEvents, setRemoteEvents] = useState<EventDto[]>([]);
  const { registeredEventIds } = useRafterDemo();

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      rafterApi.events
        .list({ limit: 20, q: query.trim() || undefined })
        .then((res) => {
          if (active) setRemoteEvents(res.data);
        })
        .catch(() => {});
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const items =
    remoteEvents.length > 0
      ? remoteEvents.map((e) => ({
          id: e.id,
          title: e.title,
          tagline: e.description.slice(0, 120),
          organizer: e.creator?.displayName ?? "RAFTER",
          dateLabel: new Date(e.startsAt).toLocaleString(),
          format:
            e.location && e.location.toLowerCase().includes("online")
              ? "Online"
              : "Offline",
          location: e.location ?? "Online",
          registered:
            e.viewerRegistrationStatus === "REGISTERED" ||
            registeredEventIds.includes(e.id),
        }))
      : DEMO_EVENTS.map((e) => ({
          id: e.id,
          title: e.title,
          tagline: e.tagline,
          organizer: e.organizer,
          dateLabel: e.dateLabel,
          format: e.format,
          location: e.location,
          registered: registeredEventIds.includes(e.id),
        }));

  const featured = items[0] ?? DEMO_EVENTS[0];
  const filtered = items.filter((event) => {
    const matchesFilter = filter === "All" || event.format === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      event.title.toLowerCase().includes(q) ||
      event.organizer.toLowerCase().includes(q) ||
      event.location.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Events</h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Hackathons, meetups, workshops, and demo nights.
          </p>
        </div>

        <div className="relative max-w-lg">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events..."
            aria-label="Search events"
            className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5">
          {EVENT_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`h-8 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                filter === f
                  ? "border-[#171A18] bg-[#171A18] text-white"
                  : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Event Banner — flat dark, sharp corners, zero glow/blur */}
      <div className="flex flex-col justify-between gap-6 border border-[#141715] bg-[#141715] p-6 text-white sm:flex-row sm:items-end sm:p-7">
        <div>
          <BrandLogo variant="mark" tone="dark" className="h-5 w-auto" alt="" />
          <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.02em] text-white">
            {featured.title}
          </h2>
          <p className="mt-1 text-[14px] font-normal text-[#C5CEC8]">{featured.tagline}</p>
          <p className="mt-3 text-[12px] font-normal text-[#B7F34A] tabular-nums">
            {featured.dateLabel} · {featured.format}
          </p>
        </div>
        <Link
          href={`/events/${featured.id}`}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-none bg-[#B7F34A] px-5 text-[13px] font-normal text-[#171A18] hover:bg-[#A5E83A]"
        >
          <span>{registeredEventIds.includes(featured.id) ? "Registered" : "Register now"}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2">
        {filtered.map((event) => (
          <Link
            key={event.id}
            href={`/events/${event.id}`}
            className="flex flex-col justify-between border-b border-r border-[#E5E9E6] p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center border border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <span
                  className={`border px-2.5 py-0.5 text-[12px] font-normal ${
                    event.registered
                      ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                      : "border-[#E5E9E6] bg-[#F7F8F7] text-[#58605A]"
                  }`}
                >
                  {event.registered ? "Registered" : event.format}
                </span>
              </div>
              <h3 className="mt-4 text-[16px] font-semibold text-[#171A18]">{event.title}</h3>
              <p className="mt-1 text-[13px] font-normal text-[#747C76]">{event.organizer}</p>
            </div>
            <p className="mt-4 border-t border-[#E5E9E6] pt-3 text-[12px] font-normal text-[#58605A] tabular-nums">
              {event.dateLabel} · {event.location}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
