"use client";

import Link from "next/link";
import { useState } from "react";
import { BookmarkIcon, SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  DEMO_COMMUNITIES,
  DEMO_COURSES,
  DEMO_EVENTS,
  DEMO_JOBS,
  DEMO_MARKETPLACE_ITEMS,
  DEMO_PROJECTS,
} from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const EXPLORE_CATEGORIES = [
  "All",
  "Jobs",
  "Learn",
  "Communities",
  "Projects",
  "Events",
  "Marketplace",
] as const;

type ExploreCategory = (typeof EXPLORE_CATEGORIES)[number];

interface ExploreCardItem {
  id: string;
  category: Exclude<ExploreCategory, "All">;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  tone: "blue" | "purple" | "lime" | "ink" | "soft";
}

const EXPLORE_ITEMS: ExploreCardItem[] = [
  {
    id: DEMO_JOBS[0].id,
    category: "Jobs",
    title: "Software Developer",
    subtitle: "Remote • Full-time",
    badge: "Google · $60k – $80k",
    href: `/jobs/${DEMO_JOBS[0].id}`,
    tone: "blue",
  },
  {
    id: DEMO_JOBS[4].id,
    category: "Jobs",
    title: "UI/UX Design Internship",
    subtitle: "Remote • Internship",
    badge: "Rafter Studio · $1.8k/mo",
    href: `/jobs/${DEMO_JOBS[4].id}`,
    tone: "purple",
  },
  {
    id: DEMO_COURSES[3].id,
    category: "Learn",
    title: "Next.js Masterclass",
    subtitle: "By Rafter Learn",
    badge: "★ 4.9 · 8h",
    href: `/learn/${DEMO_COURSES[3].id}`,
    tone: "ink",
  },
  {
    id: DEMO_PROJECTS[0].id,
    category: "Projects",
    title: "Open Source Projects",
    subtitle: "Contribute & Grow",
    badge: "42 contributors",
    href: "/projects",
    tone: "lime",
  },
  {
    id: DEMO_JOBS[5].id,
    category: "Jobs",
    title: "React Developer",
    subtitle: "Remote • Full-time",
    badge: "Vercel · $75k – $110k",
    href: `/jobs/${DEMO_JOBS[5].id}`,
    tone: "blue",
  },
  {
    id: DEMO_COMMUNITIES[0].id,
    category: "Communities",
    title: DEMO_COMMUNITIES[0].name,
    subtitle: `${DEMO_COMMUNITIES[0].membersLabel} • ${DEMO_COMMUNITIES[0].newPostsCount} new posts`,
    badge: "Tech",
    href: `/communities/${DEMO_COMMUNITIES[0].id}`,
    tone: "purple",
  },
  {
    id: DEMO_EVENTS[0].id,
    category: "Events",
    title: DEMO_EVENTS[0].title,
    subtitle: `${DEMO_EVENTS[0].dateLabel} • ${DEMO_EVENTS[0].format}`,
    badge: "Featured",
    href: `/events/${DEMO_EVENTS[0].id}`,
    tone: "ink",
  },
  {
    id: DEMO_MARKETPLACE_ITEMS[0].id,
    category: "Marketplace",
    title: DEMO_MARKETPLACE_ITEMS[0].title,
    subtitle: `by ${DEMO_MARKETPLACE_ITEMS[0].sellerName} • $${DEMO_MARKETPLACE_ITEMS[0].price}`,
    badge: "Service",
    href: `/marketplace/${DEMO_MARKETPLACE_ITEMS[0].id}`,
    tone: "soft",
  },
];

export default function ExplorePage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ExploreCategory>("All");
  const { savedIds, toggleSaved } = useRafterDemo();

  const filtered = EXPLORE_ITEMS.filter((item) => {
    const matchesCategory = category === "All" || item.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Explore
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Discover jobs, courses, communities, projects, events, and marketplace listings.
          </p>
        </div>

        {/* Search input matching Screen 7 */}
        <div className="relative max-w-xl">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything..."
            aria-label="Search anything"
            className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm text-[#171A18] placeholder:text-[#747C76] shadow-xs focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {EXPLORE_CATEGORIES.map((cat) => {
            const selected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  selected
                    ? "bg-[#B7F34A] text-[#171A18]"
                    : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Discovery Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-[24px] border border-[#E5E9E6] bg-white p-10 text-center">
          <p className="text-base font-semibold text-[#171A18]">No matching items found</p>
          <p className="mt-1 text-sm text-[#747C76]">
            Try clearing your search or switching category filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((item) => {
            const saved = savedIds.includes(item.id);
            return (
              <article
                key={`${item.category}-${item.id}`}
                className="flex items-center justify-between gap-4 rounded-[22px] border border-[#E5E9E6] bg-white p-4 shadow-[0_6px_20px_rgba(20,28,22,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(20,28,22,0.07)]"
              >
                <Link href={item.href} className="flex min-w-0 flex-1 items-center gap-3.5">
                  <UserAvatar name={item.title} size="md" tone={item.tone} className="rounded-2xl" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#F7F8F7] px-2 py-0.5 text-[10px] font-semibold text-[#747C76]">
                        {item.category}
                      </span>
                      <span className="truncate text-[11px] font-medium text-[#279A54]">
                        {item.badge}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-semibold text-[#171A18]">
                      {item.title}
                    </h2>
                    <p className="truncate text-xs text-[#747C76]">{item.subtitle}</p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => toggleSaved(item.id)}
                  aria-label={saved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                  className={`shrink-0 rounded-xl p-2 transition-colors ${
                    saved
                      ? "bg-[#F0FBD9] text-[#279A54]"
                      : "text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
                  }`}
                >
                  <BookmarkIcon filled={saved} className="h-5 w-5" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
