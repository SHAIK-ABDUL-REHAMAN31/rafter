"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { rafterApi, type UnifiedSearchResultDto } from "@/lib/api";
import {
  DEMO_COMMUNITIES,
  DEMO_COURSES,
  DEMO_EVENTS,
  DEMO_JOBS,
} from "@/lib/mock-data/rafter-data";
import { ListSkeletonRows } from "@/components/ui/skeleton";
import { StatePanel } from "@/components/ui/state-panel";

type SearchTab =
  | "all"
  | "people"
  | "posts"
  | "jobs"
  | "events"
  | "courses"
  | "communities"
  | "projects";

const TABS: Array<{ id: SearchTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "people", label: "People" },
  { id: "posts", label: "Posts" },
  { id: "jobs", label: "Jobs" },
  { id: "communities", label: "Communities" },
  { id: "events", label: "Events" },
  { id: "courses", label: "Courses" },
  { id: "projects", label: "Projects" },
];

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const urlType = (searchParams.get("type") as SearchTab | null) ?? "all";

  const [query, setQuery] = useState(urlQ);
  const [activeTab, setActiveTab] = useState<SearchTab>(
    TABS.some((t) => t.id === urlType) ? urlType : "all",
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UnifiedSearchResultDto | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await rafterApi.search.query(
          trimmed,
          activeTab,
          12,
          controller.signal,
        );
        setResult(res.data);
        setUsedFallback(false);
      } catch {
        if (controller.signal.aborted) return;
        const needle = trimmed.toLowerCase();
        setUsedFallback(true);
        setResult({
          query: trimmed,
          type: activeTab,
          people: [],
          posts: [],
          jobs: DEMO_JOBS.filter(
            (j) =>
              j.title.toLowerCase().includes(needle) ||
              j.company.toLowerCase().includes(needle) ||
              j.location.toLowerCase().includes(needle),
          ).map((j) => ({
            id: j.id,
            title: j.title,
            companyName: j.company,
            location: j.location,
            workplaceType: j.workMode,
            employmentType: j.employmentType,
          })),
          events: DEMO_EVENTS.filter((e) =>
            e.title.toLowerCase().includes(needle),
          ).map((e) => ({
            id: e.id,
            title: e.title,
            location: e.location,
            startsAt: e.dateLabel,
          })),
          courses: DEMO_COURSES.filter((c) =>
            c.title.toLowerCase().includes(needle),
          ).map((c) => ({
            id: c.id,
            title: c.title,
            category: c.category,
            level: c.duration,
          })),
          communities: DEMO_COMMUNITIES.filter((c) =>
            c.name.toLowerCase().includes(needle),
          ).map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.id,
            category: c.category,
            memberCount: parseInt(c.membersLabel.replace(/[^0-9]/g, ""), 10) || 0,
          })),
          projects: [],
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, activeTab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (activeTab !== "all") params.set("type", activeTab);
    router.replace(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const switchTab = (tab: SearchTab) => {
    setActiveTab(tab);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (tab !== "all") params.set("type", tab);
    router.replace(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const visibleResult = query.trim() ? result : null;
  const totalResults = visibleResult
    ? visibleResult.people.length +
      visibleResult.posts.length +
      visibleResult.jobs.length +
      visibleResult.communities.length +
      visibleResult.events.length +
      visibleResult.courses.length +
      visibleResult.projects.length
    : 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#171A18]">
          Search Rafter
        </h1>
        <p className="mt-1 text-[13px] text-[#58605A]">
          Find people, posts, jobs, communities, events, courses, and projects.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="rafter-search-input" className="sr-only">
          Search query
        </label>
        <input
          id="rafter-search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search skills, roles, people, or topics…"
          className="min-w-0 flex-1 rounded-none border border-[#DCE2DE] bg-white px-3.5 py-2.5 text-[14px] text-[#171A18] placeholder:text-[#747C76] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        />
        <button
          type="submit"
          className="shrink-0 rounded-none bg-[#171A18] px-5 py-2.5 text-[13px] text-white transition-colors duration-150 hover:bg-[#2a2f2c]"
        >
          Search
        </button>
      </form>

      <div className="mt-4 flex flex-wrap border-b border-[#E5E9E6]">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`rounded-none border-b-2 px-3 py-2 text-[13px] transition-colors duration-150 ${
                active
                  ? "border-[#171A18] bg-[#F0FBD9] text-[#171A18]"
                  : "border-transparent text-[#58605A] hover:text-[#171A18]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {usedFallback ? (
        <p className="mt-3 border-l-2 border-[#E9B93F] bg-white px-3 py-2 text-[12px] text-[#58605A]">
          Showing cached discovery results while live search index syncs.
        </p>
      ) : null}

      <div className="mt-5 space-y-6">
        {!query.trim() ? (
          <StatePanel
            title="Start typing to search"
            description="Try searching for React, Design, Remote, Hackathon, or a teammate's name."
          />
        ) : loading ? (
          <ListSkeletonRows count={4} />
        ) : totalResults === 0 ? (
          <StatePanel
            title={`No results for "${query.trim()}"`}
            description="Try broader keywords or switch to the All tab."
            actionLabel="Clear search"
            onAction={() => {
              setQuery("");
              router.replace("/search");
            }}
          />
        ) : (
          <>
            {result && result.people.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  People ({result.people.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.people.map((person) => (
                    <Link
                      key={person.id}
                      href={`/profile/${person.username}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#171A18]">
                          {person.displayName}
                        </p>
                        <p className="truncate text-[12px] text-[#58605A]">
                          @{person.username}
                          {person.headline ? ` · ${person.headline}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] text-[#58605A]">
                        View
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.posts.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Posts ({result.posts.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.posts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/posts/${post.id}`}
                      className="block px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <p className="text-[12px] text-[#58605A]">
                        {post.authorDisplayName} · @{post.authorUsername}
                      </p>
                      <p className="mt-1 line-clamp-2 break-words text-[14px] text-[#171A18]">
                        {post.body}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.jobs.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Jobs ({result.jobs.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.jobs.map((job) => (
                    <Link
                      key={job.id}
                      href={`/jobs/${job.id}`}
                      className="block px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <p className="text-[14px] font-semibold text-[#171A18]">
                        {job.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#58605A]">
                        {job.companyName} · {job.location} · {job.workplaceType}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.communities.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Communities ({result.communities.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.communities.map((community) => (
                    <Link
                      key={community.id}
                      href={`/communities/${community.slug || community.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#171A18]">
                          {community.name}
                        </p>
                        <p className="text-[12px] text-[#58605A]">
                          {community.category} · {community.memberCount.toLocaleString()} members
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] text-[#58605A]">Open</span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.events.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Events ({result.events.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.events.map((event) => (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className="block px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <p className="text-[14px] font-semibold text-[#171A18]">
                        {event.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#58605A]">
                        {event.location}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.courses.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Courses ({result.courses.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.courses.map((course) => (
                    <Link
                      key={course.id}
                      href={`/learn/${course.id}`}
                      className="block px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <p className="text-[14px] font-semibold text-[#171A18]">
                        {course.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#58605A]">
                        {course.category} · {course.level}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {result && result.projects.length > 0 ? (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#58605A]">
                  Projects ({result.projects.length})
                </h2>
                <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
                  {result.projects.map((project) => (
                    <Link
                      key={project.id}
                      href="/projects"
                      className="block px-4 py-3 transition-colors duration-150 hover:bg-[#F7F8F7]"
                    >
                      <p className="text-[14px] font-semibold text-[#171A18]">
                        {project.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#58605A]">
                        {project.status}
                        {project.skills.length > 0
                          ? ` · ${project.skills.slice(0, 3).join(", ")}`
                          : ""}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function SearchContentRouter() {
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const urlType = searchParams.get("type") ?? "all";
  return <SearchContent key={`${urlQ}::${urlType}`} />;
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
          <ListSkeletonRows count={4} />
        </div>
      }
    >
      <SearchContentRouter />
    </Suspense>
  );
}
