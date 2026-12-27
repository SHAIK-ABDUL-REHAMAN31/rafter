"use client";

import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  BookOpenIcon,
  BookmarkIcon,
  BriefcaseIcon,
  CalendarIcon,
  HeartIcon,
  MessageSquareIcon,
  UsersIcon,
} from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_COMMUNITIES, DEMO_JOBS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const QUICK_TILES = [
  {
    label: "Jobs",
    href: "/jobs",
    icon: BriefcaseIcon,
    bg: "bg-[#EEF3FA] text-[#2F66C8]",
    sub: "6 new",
  },
  {
    label: "Learn",
    href: "/learn",
    icon: BookOpenIcon,
    bg: "bg-[#EFEFFA] text-[#5B4CE0]",
    sub: "4 courses",
  },
  {
    label: "Connect",
    href: "/connect",
    icon: UsersIcon,
    bg: "bg-[#F0FBD9] text-[#279A54]",
    sub: "4 peers",
  },
  {
    label: "Events",
    href: "/events",
    icon: CalendarIcon,
    bg: "bg-[#FFF5E5] text-[#B86E00]",
    sub: "Live soon",
  },
];

export default function HomePage() {
  const { user, posts, likedPostIds, toggleLikePost, savedIds, toggleSaved, joinedCommunityIds } =
    useRafterDemo();

  return (
    <div className="flex flex-col gap-6">
      {/* Greeting Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] border border-[#E5E9E6] bg-white p-5 shadow-[0_8px_28px_rgba(20,28,22,0.04)] sm:p-6">
        <div className="flex items-center gap-4">
          <UserAvatar name={user.name} size="lg" tone="ink" className="h-14 w-14 text-xl" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-[32px]">
              Good morning, {user.name}!
            </h1>
            <p className="mt-0.5 text-sm text-[#747C76]">
              What would you like to explore today?
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/explore"
            className="rounded-full border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2 text-xs font-normal text-[#171A18] hover:bg-[#EEF1EF]"
          >
            Saved ({savedIds.length})
          </Link>
          <Link
            href="/profile"
            className="rounded-full bg-[#B7F34A] px-4 py-2 text-xs font-normal text-[#171A18] hover:bg-[#A5E83A]"
          >
            View Profile
          </Link>
        </div>
      </section>

      {/* 4 Quick-Access Feature Tiles */}
      <section aria-label="Quick access">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {QUICK_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.label}
                href={tile.href}
                className="group flex flex-col items-center justify-center rounded-[22px] border border-[#E5E9E6] bg-white p-4 text-center transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(20,28,22,0.06)]"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tile.bg}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mt-2.5 text-sm font-normal text-[#171A18]">{tile.label}</span>
                <span className="text-[11px] font-medium text-[#747C76]">{tile.sub}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Content + Right Rail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Featured Hackathon Banner */}
          <section className="relative overflow-hidden rounded-[26px] bg-[#141715] p-6 text-white shadow-[0_18px_44px_rgba(16,20,18,0.18)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 right-6 h-40 w-40 rotate-12 rounded-3xl bg-gradient-to-tr from-[#7CD21A] via-[#AAFF00] to-[#C8FF5C] opacity-25 blur-xl"
            />
            <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-[#B7F34A]">
                  <BrandLogo variant="mark" tone="dark" className="h-3 w-auto" alt="" />
                  <span>Featured Event · Dec 20 – 22</span>
                </div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[26px]">
                  Rafter Hackathon
                </h2>
                <p className="mt-1 text-sm text-white/75">Build • Innovate • Grow</p>
              </div>

              <Link
                href="/events/rafter-hackathon"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#B7F34A] px-6 py-3 text-sm font-semibold text-[#171A18] transition-colors hover:bg-[#A5E83A]"
              >
                <span>Join Now</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* For You Feed */}
          <section aria-label="For You feed" className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#171A18]">For You</h2>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1 text-xs font-normal text-[#747C76] hover:text-[#171A18]"
              >
                <span>See all</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {posts.map((post) => {
              const liked = likedPostIds.includes(post.id);
              const saved = savedIds.includes(post.id);
              return (
                <article
                  key={post.id}
                  className="rounded-[22px] border border-[#E5E9E6] bg-white p-5 transition-shadow hover:shadow-[0_8px_24px_rgba(20,28,22,0.05)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={post.authorName} size="sm" tone="blue" />
                      <div>
                        <p className="text-[15px] font-semibold leading-tight text-[#171A18]">
                          {post.authorName}
                        </p>
                        <p className="mt-0.5 text-xs font-normal text-[#747C76]">
                          {post.communityName} · {post.timeAgo}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#F0FBD9] px-2.5 py-1 text-[11px] font-normal text-[#171A18]">
                      {post.tag}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-[18px] font-semibold leading-snug tracking-tight text-[#171A18] sm:text-[19px]">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-normal leading-relaxed text-[#58605A]">
                    {post.body}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#EEF1EF] pt-3">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLikePost(post.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                          liked ? "text-[#D95757]" : "text-[#747C76] hover:text-[#171A18]"
                        }`}
                      >
                        <HeartIcon filled={liked} className="h-4 w-4" />
                        <span>{post.likes + (liked ? 1 : 0)}</span>
                      </button>

                      <Link
                        href={`/communities/${post.communityId}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747C76] hover:text-[#171A18]"
                      >
                        <MessageSquareIcon className="h-4 w-4" />
                        <span>{post.comments}</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSaved(post.id)}
                      aria-label={saved ? "Remove bookmark" : "Save post"}
                      className={`rounded-lg p-1.5 transition-colors ${
                        saved ? "text-[#279A54]" : "text-[#747C76] hover:text-[#171A18]"
                      }`}
                    >
                      <BookmarkIcon filled={saved} className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>

        {/* Right Rail: Recommended Jobs & Communities */}
        <aside className="flex flex-col gap-5 lg:col-span-4">
          <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#171A18]">Top Job Matches</h2>
              <Link href="/jobs" className="text-xs font-normal text-[#747C76] hover:text-[#171A18]">
                All jobs
              </Link>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {DEMO_JOBS.slice(0, 3).map((job) => (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EEF1EF] bg-[#F7F8F7] p-3 transition-colors hover:bg-[#EEF1EF]"
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar name={job.company} size="sm" tone="soft" />
                    <div>
                      <p className="text-xs font-semibold text-[#171A18]">{job.title}</p>
                      <p className="text-[11px] text-[#747C76]">
                        {job.company} · {job.workMode}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#279A54]">View</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-[22px] border border-[#E5E9E6] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#171A18]">Communities</h2>
              <Link
                href="/communities"
                className="text-xs font-normal text-[#747C76] hover:text-[#171A18]"
              >
                Explore
              </Link>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {DEMO_COMMUNITIES.slice(0, 3).map((community) => {
                const joined = joinedCommunityIds.includes(community.id);
                return (
                  <Link
                    key={community.id}
                    href={`/communities/${community.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EEF1EF] bg-[#F7F8F7] p-3 hover:bg-[#EEF1EF]"
                  >
                    <div className="flex items-center gap-3">
                      <UserAvatar name={community.name} size="sm" tone="purple" />
                      <div>
                        <p className="text-xs font-semibold text-[#171A18]">{community.name}</p>
                        <p className="text-[11px] text-[#747C76]">{community.membersLabel}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        joined ? "bg-[#F0FBD9] text-[#171A18]" : "bg-white text-[#747C76]"
                      }`}
                    >
                      {joined ? "Joined" : "Join"}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
