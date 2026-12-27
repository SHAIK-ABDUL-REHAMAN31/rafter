"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CalendarIcon, SearchIcon } from "@/components/ui/platform-icons";
import { DEMO_EVENTS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const EVENT_FILTERS = ["All", "Online", "Offline"] as const;

export default function EventsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof EVENT_FILTERS)[number]>("All");
  const { registeredEventIds } = useRafterDemo();

  const featured = DEMO_EVENTS[0];
  const filtered = DEMO_EVENTS.filter((event) => {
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Events
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Hackathons, community meetups, workshops, and demo nights.
          </p>
        </div>

        <div className="relative max-w-xl">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events..."
            aria-label="Search events"
            className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
          />
        </div>

        <div className="flex gap-2">
          {EVENT_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
                filter === f
                  ? "bg-[#171A18] text-white"
                  : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Hackathon Card matching Screen 13 */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#141715] p-6 text-white shadow-[0_20px_50px_rgba(16,20,18,0.22)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 right-0 h-48 w-48 rotate-12 rounded-3xl bg-gradient-to-tr from-[#7CD21A] via-[#AAFF00] to-[#C8FF5C] opacity-25 blur-xl"
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <BrandLogo variant="mark" tone="dark" className="h-5 w-auto" alt="" />
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">{featured.title}</h2>
            <p className="mt-1 text-sm text-white/75">{featured.tagline}</p>
            <p className="mt-3 text-xs font-medium text-[#B7F34A]">
              {featured.dateLabel} · {featured.format}
            </p>
          </div>
          <Link
            href={`/events/${featured.id}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B7F34A] px-6 py-3 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
          >
            <span>{registeredEventIds.includes(featured.id) ? "Registered ✓" : "Register Now"}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((event) => {
          const registered = registeredEventIds.includes(event.id);
          return (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className="flex flex-col justify-between rounded-[22px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(20,28,22,0.07)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F0FBD9] text-[#171A18]">
                    <CalendarIcon className="h-5 w-5" />
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                      registered
                        ? "bg-[#F0FBD9] text-[#279A54]"
                        : "bg-[#F7F8F7] text-[#747C76]"
                    }`}
                  >
                    {registered ? "Registered" : event.format}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#171A18]">{event.title}</h3>
                <p className="mt-1 text-xs text-[#747C76]">{event.organizer}</p>
              </div>
              <p className="mt-4 border-t border-[#EEF1EF] pt-3 text-xs font-medium text-[#171A18]">
                {event.dateLabel} · {event.location}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
