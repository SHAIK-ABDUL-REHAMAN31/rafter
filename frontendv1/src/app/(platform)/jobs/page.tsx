"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookmarkIcon, SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { rafterApi, type JobDto } from "@/lib/api";
import { DEMO_JOBS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const JOB_FILTERS = ["All", "Remote", "Internship", "Full-time"] as const;

export default function JobsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof JOB_FILTERS)[number]>("All");
  const [remoteJobs, setRemoteJobs] = useState<JobDto[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const { savedIds, toggleSaved, appliedJobIds } = useRafterDemo();

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const workplaceType = filter === "Remote" ? "REMOTE" : undefined;
      const employmentType =
        filter === "Internship"
          ? "INTERNSHIP"
          : filter === "Full-time"
            ? "FULL_TIME"
            : undefined;
      rafterApi.jobs
        .list({
          limit: 20,
          q: query.trim() || undefined,
          workplaceType,
          employmentType,
        })
        .then((res) => {
          if (controller.signal.aborted) return;
          setRemoteJobs(res.data);
          setNextCursor(res.page.nextCursor);
        })
        .catch(() => {});
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, filter]);

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await rafterApi.jobs.list({ limit: 20, cursor: nextCursor });
      setRemoteJobs((prev) => [...prev, ...res.data]);
      setNextCursor(res.page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }

  const displayJobs =
    remoteJobs.length > 0
      ? remoteJobs.map((job) => ({
          id: job.id,
          title: job.title,
          company: job.company.name,
          workMode: job.workplaceType.replace("_", " "),
          employmentType: job.employmentType.replace("_", " "),
          salary:
            job.salaryMin && job.salaryMax
              ? `${job.currency ?? ""} ${job.salaryMin} – ${job.salaryMax}`.trim()
              : "Salary disclosed on interview",
          tags: [job.location, job.workplaceType.replace("_", " ")],
        }))
      : DEMO_JOBS.filter((job) => {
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
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Jobs</h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Open roles and internships across product and engineering teams.
          </p>
        </div>

        <div className="relative max-w-lg">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, companies, or skills..."
            aria-label="Search jobs"
            className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {JOB_FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`h-8 shrink-0 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                  active
                    ? "border-[#171A18] bg-[#171A18] text-white"
                    : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        {displayJobs.map((job) => {
          const saved = savedIds.includes(job.id);
          const applied = appliedJobIds.includes(job.id);
          return (
            <article
              key={job.id}
              className="flex flex-col justify-between gap-4 p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7] sm:flex-row sm:items-center"
            >
              <Link href={`/jobs/${job.id}`} className="flex min-w-0 flex-1 items-start gap-4">
                <UserAvatar name={job.company} size="md" tone="soft" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-semibold text-[#171A18]">{job.title}</h2>
                    {applied && (
                      <span className="border border-[#DCEFB4] bg-[#F0FBD9] px-2 py-0.5 text-[12px] font-normal text-[#171A18]">
                        Applied
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] font-normal text-[#58605A]">
                    {job.company} · {job.workMode} · {job.employmentType}
                  </p>
                  <p className="mt-1 text-[13px] font-normal text-[#171A18] tabular-nums">
                    {job.salary}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {job.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="border border-[#E5E9E6] bg-[#F7F8F7] px-2 py-0.5 text-[12px] font-normal text-[#58605A]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>

              <div className="flex items-center justify-end gap-2 sm:shrink-0">
                <button
                  type="button"
                  onClick={() => toggleSaved(job.id, "JOB")}
                  aria-label={saved ? "Unsave job" : "Save job"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-none border transition-[background-color,border-color,color] duration-150 ${
                    saved
                      ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                      : "border-[#DCE2DE] bg-white text-[#747C76] hover:text-[#171A18]"
                  }`}
                >
                  <BookmarkIcon filled={saved} className="h-4 w-4" />
                </button>
                <Link
                  href={`/jobs/${job.id}`}
                  className="inline-flex h-9 items-center justify-center rounded-none bg-[#B7F34A] px-4 text-[13px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A]"
                >
                  {applied ? "View status" : "View & apply"}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {nextCursor && (
        <button
          type="button"
          disabled={loadingMore}
          onClick={() => void handleLoadMore()}
          className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white text-[13px] text-[#171A18] hover:bg-[#EEF1EF]"
        >
          {loadingMore ? "Loading…" : "Load more jobs"}
        </button>
      )}
    </div>
  );
}
