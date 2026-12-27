"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BookOpenIcon, SearchIcon, StarIcon } from "@/components/ui/platform-icons";
import { DEMO_COURSES } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const LEARN_FILTERS = ["All", "Popular", "Trending", "Free"] as const;

export default function LearnPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof LEARN_FILTERS)[number]>("All");
  const { enrolledCourseIds } = useRafterDemo();

  const featured = DEMO_COURSES[0];
  const filtered = DEMO_COURSES.filter((course) => {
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Learn
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Practical courses and career bootcamps curated for modern builders.
          </p>
        </div>

        <div className="relative max-w-xl">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses..."
            aria-label="Search courses"
            className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {LEARN_FILTERS.map((f) => {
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

      {/* Featured Purple Course Banner matching Screen 9 */}
      <Link
        href={`/learn/${featured.id}`}
        className="group relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#8B7CF6] via-[#7A7AF2] to-[#6D9BEF] p-6 text-white shadow-[0_16px_40px_rgba(109,155,239,0.22)] transition-transform hover:-translate-y-0.5 sm:p-7"
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
              Featured Bootcamp · {featured.priceLabel}
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              {featured.title}
            </h2>
            <p className="mt-1 text-sm text-white/85">
              {featured.provider} · ★ {featured.rating} ({featured.studentsLabel}) · {featured.duration}
            </p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#B7F34A] px-5 py-2.5 text-sm font-semibold text-[#171A18] group-hover:bg-[#A5E83A]">
            <span>{enrolledCourseIds.includes(featured.id) ? "Continue" : "Start Learning"}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </span>
        </div>
      </Link>

      {/* Course Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((course) => {
          const enrolled = enrolledCourseIds.includes(course.id);
          return (
            <Link
              key={course.id}
              href={`/learn/${course.id}`}
              className="flex flex-col justify-between rounded-[22px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(20,28,22,0.07)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFEFFA] text-[#5B4CE0]">
                    <BookOpenIcon className="h-5 w-5" />
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      course.priceLabel === "Free"
                        ? "bg-[#F0FBD9] text-[#279A54]"
                        : "bg-[#EEF1EF] text-[#171A18]"
                    }`}
                  >
                    {course.priceLabel}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-semibold text-[#171A18]">{course.title}</h3>
                <p className="mt-1 text-xs text-[#747C76]">{course.provider}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EEF1EF] pt-3 text-xs font-medium text-[#747C76]">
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
