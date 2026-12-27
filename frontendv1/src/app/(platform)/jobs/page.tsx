"use client";

import Link from "next/link";
import { useState } from "react";
import { BookmarkIcon, SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_JOBS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const JOB_FILTERS = ["All", "Remote", "Internship", "Full-time"] as const;

export default function JobsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof JOB_FILTERS)[number]>("All");
  const { savedIds, toggleSaved, appliedJobIds } = useRafterDemo();

  const filtered = DEMO_JOBS.filter((job) => {
    const matchesFilter =
      filter === "All" ||
      (filter === "Remote" && job.workMode === "Remote") ||
      job.employmentType === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.tags.some((t) => t.toLowerCase().includes(q));
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Jobs
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Curated roles and internships across leading product teams.
          </p>
        </div>

        <div className="relative max-w-xl">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, companies, or skills..."
            aria-label="Search jobs"
            className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {JOB_FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-[#171A18] text-white"
                    : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((job) => {
          const saved = savedIds.includes(job.id);
          const applied = appliedJobIds.includes(job.id);
          return (
            <article
              key={job.id}
              className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)] transition-all hover:shadow-[0_10px_28px_rgba(20,28,22,0.07)] sm:flex-row sm:items-center"
            >
              <Link href={`/jobs/${job.id}`} className="flex min-w-0 flex-1 items-start gap-4">
                <UserAvatar
                  name={job.company}
                  size="md"
                  tone="soft"
                  className={`rounded-2xl ${job.badgeColor}`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-[#171A18]">{job.title}</h2>
                    {applied && (
                      <span className="rounded-full bg-[#F0FBD9] px-2.5 py-0.5 text-[11px] font-semibold text-[#279A54]">
                        Applied
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-[#747C76]">
                    {job.company} • {job.workMode} • {job.employmentType}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#171A18]">{job.salary}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {job.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#F7F8F7] px-2.5 py-0.5 text-[11px] font-medium text-[#747C76]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>

              <div className="flex items-center justify-end gap-2.5 sm:shrink-0">
                <button
                  type="button"
                  onClick={() => toggleSaved(job.id)}
                  aria-label={saved ? "Unsave job" : "Save job"}
                  className={`rounded-full border p-2.5 transition-colors ${
                    saved
                      ? "border-[#B7F34A] bg-[#F0FBD9] text-[#279A54]"
                      : "border-[#E5E9E6] bg-white text-[#747C76] hover:text-[#171A18]"
                  }`}
                >
                  <BookmarkIcon filled={saved} className="h-4 w-4" />
                </button>
                <Link
                  href={`/jobs/${job.id}`}
                  className="rounded-full bg-[#B7F34A] px-5 py-2.5 text-xs font-semibold text-[#171A18] hover:bg-[#A5E83A]"
                >
                  {applied ? "View Status" : "View & Apply"}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
