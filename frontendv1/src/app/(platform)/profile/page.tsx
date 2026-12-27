"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/ui/auth-icons";
import { BookmarkIcon, FolderKanbanIcon, SettingsIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_JOBS, DEMO_PROJECTS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

type ProfileTab = "Overview" | "Projects" | "Saved";

export default function ProfilePage() {
  const { user, savedIds, posts } = useRafterDemo();
  const [tab, setTab] = useState<ProfileTab>("Overview");

  const savedJobs = DEMO_JOBS.filter((j) => savedIds.includes(j.id));

  return (
    <div className="flex flex-col gap-6">
      {/* Profile Hero Card matching Screen 17 */}
      <section className="rounded-[28px] border border-[#E5E9E6] bg-white p-6 text-center shadow-[0_8px_28px_rgba(20,28,22,0.05)] sm:p-8">
        <div className="mx-auto flex flex-col items-center">
          <UserAvatar name={user.name} size="xl" tone="ink" />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#171A18] sm:text-[30px]">
            {user.name}
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#747C76]">{user.handle}</p>
          <p className="mt-2 max-w-md text-sm text-[#171A18]">{user.bio}</p>
          <p className="mt-1 text-xs text-[#747C76]">{user.location}</p>

          {/* Stats row matching Screen 17 */}
          <div className="mt-6 grid w-full max-w-md grid-cols-3 divide-x divide-[#EEF1EF] rounded-2xl border border-[#EEF1EF] bg-[#F7F8F7] py-3.5">
            <div>
              <p className="text-lg font-semibold text-[#171A18]">{user.postsCount}</p>
              <p className="text-xs text-[#747C76]">Posts</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-[#171A18]">{user.followersLabel}</p>
              <p className="text-xs text-[#747C76]">Followers</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-[#171A18]">{user.followingCount}</p>
              <p className="text-xs text-[#747C76]">Following</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/settings/profile"
              className="rounded-full bg-[#B7F34A] px-6 py-2.5 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
            >
              Edit Profile
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E9E6] bg-white px-5 py-2.5 text-sm font-semibold text-[#171A18] hover:bg-[#EEF1EF]"
            >
              <SettingsIcon className="h-4 w-4" />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Profile Tabs */}
      <div className="flex gap-2">
        {(["Overview", "Projects", "Saved"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
              tab === t
                ? "bg-[#171A18] text-white"
                : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-[24px] border border-[#E5E9E6] bg-white p-5">
            <h2 className="text-base font-semibold text-[#171A18]">Skills</h2>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {user.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-[#E5E9E6] bg-[#F7F8F7] px-3.5 py-1.5 text-xs font-medium text-[#171A18]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[24px] border border-[#E5E9E6] bg-white p-5">
            <h2 className="text-base font-semibold text-[#171A18]">Shortcuts</h2>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                href="/projects"
                className="flex items-center justify-between rounded-2xl bg-[#F7F8F7] px-4 py-3 text-sm font-medium text-[#171A18] hover:bg-[#EEF1EF]"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanbanIcon className="h-4 w-4 text-[#747C76]" />
                  My Projects
                </span>
                <ArrowRightIcon className="h-4 w-4 text-[#747C76]" />
              </Link>
              <button
                type="button"
                onClick={() => setTab("Saved")}
                className="flex items-center justify-between rounded-2xl bg-[#F7F8F7] px-4 py-3 text-sm font-medium text-[#171A18] hover:bg-[#EEF1EF]"
              >
                <span className="flex items-center gap-2.5">
                  <BookmarkIcon className="h-4 w-4 text-[#747C76]" />
                  Saved Items ({savedIds.length})
                </span>
                <ArrowRightIcon className="h-4 w-4 text-[#747C76]" />
              </button>
            </div>
          </div>

          <div className="rounded-[24px] border border-[#E5E9E6] bg-white p-5 md:col-span-2">
            <h2 className="text-base font-semibold text-[#171A18]">Recent Activity</h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {posts.slice(0, 2).map((post) => (
                <div key={post.id} className="rounded-2xl bg-[#F7F8F7] p-4">
                  <p className="text-xs font-normal text-[#747C76]">
                    <span className="font-semibold text-[#171A18]">{post.authorName}</span> ·{" "}
                    {post.communityName} · {post.timeAgo}
                  </p>
                  <p className="mt-1 text-base font-semibold text-[#171A18]">{post.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "Projects" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {DEMO_PROJECTS.map((project) => (
            <div
              key={project.id}
              className="rounded-[22px] border border-[#E5E9E6] bg-white p-5"
            >
              <span className="rounded-full bg-[#F0FBD9] px-2.5 py-0.5 text-[11px] font-semibold text-[#171A18]">
                {project.status}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#171A18]">{project.title}</h3>
              <p className="mt-1 text-xs text-[#747C76]">{project.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "Saved" && (
        <div className="rounded-[24px] border border-[#E5E9E6] bg-white p-5">
          <h2 className="text-base font-semibold text-[#171A18]">
            Saved Items ({savedIds.length})
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {savedJobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="flex items-center justify-between rounded-2xl bg-[#F7F8F7] p-3.5 hover:bg-[#EEF1EF]"
              >
                <div>
                  <p className="text-sm font-semibold text-[#171A18]">{job.title}</p>
                  <p className="text-xs text-[#747C76]">
                    {job.company} · {job.salary}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#279A54]">Open</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
