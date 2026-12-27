"use client";

import Link from "next/link";
import { useState } from "react";
import { SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  DEMO_COMMUNITIES,
  DEMO_CONNECTIONS,
  DEMO_COURSES,
  DEMO_EVENTS,
  DEMO_JOBS,
  DEMO_MARKETPLACE_ITEMS,
} from "@/lib/mock-data/rafter-data";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const jobs = DEMO_JOBS.filter(
    (j) => !q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q),
  );
  const courses = DEMO_COURSES.filter((c) => !q || c.title.toLowerCase().includes(q));
  const communities = DEMO_COMMUNITIES.filter((c) => !q || c.name.toLowerCase().includes(q));
  const events = DEMO_EVENTS.filter((e) => !q || e.title.toLowerCase().includes(q));
  const people = DEMO_CONNECTIONS.filter((p) => !q || p.name.toLowerCase().includes(q));
  const listings = DEMO_MARKETPLACE_ITEMS.filter((m) => !q || m.title.toLowerCase().includes(q));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
          Search Rafter
        </h1>
        <p className="mt-1 text-sm text-[#747C76]">
          Instant results across jobs, courses, people, communities, events, and marketplace.
        </p>

        <div className="relative mt-4 max-w-xl">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try React, Google, Hackathon, Sarah..."
            className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
          />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#171A18]">Jobs ({jobs.length})</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {jobs.slice(0, 4).map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={job.company} size="sm" tone="blue" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{job.title}</p>
                  <p className="text-xs text-[#747C76]">
                    {job.company} · {job.salary}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#171A18]">Courses ({courses.length})</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {courses.slice(0, 4).map((course) => (
              <Link
                key={course.id}
                href={`/learn/${course.id}`}
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={course.title} size="sm" tone="purple" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{course.title}</p>
                  <p className="text-xs text-[#747C76]">
                    {course.provider} · {course.priceLabel}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#171A18]">
            People &amp; Communities ({people.length + communities.length})
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {people.slice(0, 2).map((person) => (
              <Link
                key={person.id}
                href="/connect"
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={person.name} size="sm" tone="ink" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{person.name}</p>
                  <p className="text-xs text-[#747C76]">{person.role}</p>
                </div>
              </Link>
            ))}
            {communities.slice(0, 2).map((community) => (
              <Link
                key={community.id}
                href={`/communities/${community.id}`}
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={community.name} size="sm" tone="lime" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{community.name}</p>
                  <p className="text-xs text-[#747C76]">{community.membersLabel}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#171A18]">
            Events &amp; Marketplace ({events.length + listings.length})
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {events.slice(0, 2).map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={event.title} size="sm" tone="ink" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{event.title}</p>
                  <p className="text-xs text-[#747C76]">{event.dateLabel}</p>
                </div>
              </Link>
            ))}
            {listings.slice(0, 2).map((item) => (
              <Link
                key={item.id}
                href={`/marketplace/${item.id}`}
                className="flex items-center gap-3 rounded-xl bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
              >
                <UserAvatar name={item.sellerName} size="sm" tone="soft" />
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{item.title}</p>
                  <p className="text-xs text-[#747C76]">
                    by {item.sellerName} · ${item.price}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
