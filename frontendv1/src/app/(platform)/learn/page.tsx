"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BookOpenIcon, SearchIcon, StarIcon } from "@/components/ui/platform-icons";
import { rafterApi, type CourseDto } from "@/lib/api";
import { DEMO_COURSES } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const LEARN_FILTERS = ["All", "Popular", "Trending", "Free"] as const;

export default function LearnPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof LEARN_FILTERS)[number]>("All");
  const [remoteCourses, setRemoteCourses] = useState<CourseDto[]>([]);
  const { enrolledCourseIds } = useRafterDemo();

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      rafterApi.courses
        .list({ limit: 20, q: query.trim() || undefined })
        .then((res) => {
          if (active) setRemoteCourses(res.data);
        })
        .catch(() => {});
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const items =
    remoteCourses.length > 0
      ? remoteCourses.map((c) => ({
          id: c.id,
          title: c.title,
          provider: "RAFTER Learn",
          rating: "4.9",
          studentsLabel: c.level,
          duration: c.category ?? "Self-paced",
          priceLabel: "Free",
          category: "Popular",
        }))
      : DEMO_COURSES;

  const featured = items[0] ?? DEMO_COURSES[0];
  const filtered = items.filter((course) => {
    const matchesFilter =
      filter === "All" ||
      (filter === "Free" && course.priceLabel === "Free") ||
      course.category === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q || course.title.toLowerCase().includes(q) || course.provider.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Learn</h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Structured courses and tracks built for developers and designers.
          </p>
        </div>

        <div className="relative max-w-lg">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses..."
            aria-label="Search courses"
            className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {LEARN_FILTERS.map((f) => {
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

      {/* Featured course row — flat dark surface, zero gradient/blur/radius */}
      <Link
        href={`/learn/${featured.id}`}
        className="flex flex-col justify-between gap-5 border border-[#141715] bg-[#141715] p-6 text-white transition-[background-color] duration-150 hover:bg-[#1E2320] sm:flex-row sm:items-end"
      >
        <div>
          <span className="inline-block border border-[#262B28] bg-[#202522] px-2.5 py-0.5 text-[12px] font-normal text-[#B7F34A]">
            Featured · {featured.priceLabel}
          </span>
          <h2 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-white">
            {featured.title}
          </h2>
          <p className="mt-1 text-[13px] font-normal text-[#C5CEC8] tabular-nums">
            {featured.provider} · {featured.rating} ({featured.studentsLabel}) · {featured.duration}
          </p>
        </div>

        <span className="inline-flex h-10 shrink-0 items-center gap-2 rounded-none bg-[#B7F34A] px-5 text-[13px] font-normal text-[#171A18]">
          <span>{enrolledCourseIds.includes(featured.id) ? "Continue" : "Start learning"}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </span>
      </Link>

      {/* Sharp hairline grid */}
      <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2">
        {filtered.map((course) => {
          const enrolled = enrolledCourseIds.includes(course.id);
          return (
            <Link
              key={course.id}
              href={`/learn/${course.id}`}
              className="flex flex-col justify-between border-b border-r border-[#E5E9E6] p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center border border-[#E5E9E6] bg-[#EFEFFA] text-[#5B4CE0]">
                    <BookOpenIcon className="h-5 w-5" />
                  </span>
                  <span
                    className={`border px-2.5 py-0.5 text-[12px] font-normal ${
                      course.priceLabel === "Free"
                        ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                        : "border-[#E5E9E6] bg-[#F7F8F7] text-[#171A18]"
                    }`}
                  >
                    {course.priceLabel}
                  </span>
                </div>

                <h3 className="mt-4 text-[16px] font-semibold text-[#171A18]">{course.title}</h3>
                <p className="mt-1 text-[13px] font-normal text-[#747C76]">{course.provider}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E5E9E6] pt-3 text-[12px] font-normal text-[#747C76] tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#171A18]">
                  <StarIcon className="h-3.5 w-3.5 text-[#E9B93F]" />
                  {course.rating} ({course.studentsLabel})
                </span>
                <span>{enrolled ? "Enrolled · Resume" : course.duration}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
