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
    <div className="mx-auto flex max-w-[960px] flex-col gap-6">
      <section className="border border-[#E5E9E6] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-5">
            <UserAvatar name={user.name} size="lg" tone="ink" />
            <div>
              <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">
                {user.name}
              </h1>
              <p className="mt-0.5 text-[13px] font-normal text-[#747C76]">{user.handle}</p>
              <p className="mt-2 max-w-md text-[14px] font-normal text-[#171A18]">{user.bio}</p>
              <p className="mt-0.5 text-[12px] font-normal text-[#747C76]">{user.location}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/settings/profile"
              className="inline-flex h-9 items-center rounded-none bg-[#B7F34A] px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#A5E83A]"
            >
              Edit profile
            </Link>
            <Link
              href="/settings"
              className="inline-flex h-9 items-center gap-1.5 rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
            >
              <SettingsIcon className="h-4 w-4" />
              <span>Settings</span>
            </Link>
          </div>
        </div>

        <div className="mt-6 grid max-w-md grid-cols-3 divide-x divide-[#E5E9E6] border border-[#E5E9E6] bg-[#F7F8F7] py-3 text-center">
          <div>
            <p className="text-[18px] font-semibold text-[#171A18] tabular-nums">
              {user.postsCount}
            </p>
            <p className="text-[12px] font-normal text-[#747C76]">Posts</p>
          </div>
          <div>
            <p className="text-[18px] font-semibold text-[#171A18] tabular-nums">
              {user.followersLabel}
            </p>
            <p className="text-[12px] font-normal text-[#747C76]">Followers</p>
          </div>
          <div>
            <p className="text-[18px] font-semibold text-[#171A18] tabular-nums">
              {user.followingCount}
            </p>
            <p className="text-[12px] font-normal text-[#747C76]">Following</p>
          </div>
        </div>
      </section>

      <div className="flex gap-1.5">
        {(["Overview", "Projects", "Saved"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`h-9 rounded-none border px-4 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
              tab === t
                ? "border-[#171A18] bg-[#171A18] text-white"
                : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Overview" && (
        <div className="grid border-l border-t border-[#E5E9E6] bg-white md:grid-cols-2">
          <div className="border-b border-r border-[#E5E9E6] p-5">
            <h2 className="text-[15px] font-semibold text-[#171A18]">Skills</h2>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {user.skills.map((skill) => (
                <span
                  key={skill}
                  className="border border-[#E5E9E6] bg-[#F7F8F7] px-3 py-1 text-[12px] font-normal text-[#171A18]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="border-b border-r border-[#E5E9E6] p-5">
            <h2 className="text-[15px] font-semibold text-[#171A18]">Shortcuts</h2>
            <div className="mt-3 divide-y divide-[#E5E9E6] border border-[#E5E9E6]">
              <Link
                href="/projects"
                className="flex items-center justify-between px-4 py-3 text-[14px] font-normal text-[#171A18] hover:bg-[#F7F8F7]"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanbanIcon className="h-4 w-4 text-[#747C76]" />
                  My projects
                </span>
                <ArrowRightIcon className="h-4 w-4 text-[#747C76]" />
              </Link>
              <button
                type="button"
                onClick={() => setTab("Saved")}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-[14px] font-normal text-[#171A18] hover:bg-[#F7F8F7]"
              >
                <span className="flex items-center gap-2.5">
                  <BookmarkIcon className="h-4 w-4 text-[#747C76]" />
                  Saved items ({savedIds.length})
                </span>
                <ArrowRightIcon className="h-4 w-4 text-[#747C76]" />
              </button>
            </div>
          </div>

          <div className="border-b border-r border-[#E5E9E6] p-5 md:col-span-2">
            <h2 className="text-[15px] font-semibold text-[#171A18]">Recent activity</h2>
            <div className="mt-3 divide-y divide-[#E5E9E6] border border-[#E5E9E6]">
              {posts.slice(0, 2).map((post) => (
                <div key={post.id} className="p-4">
                  <p className="text-[12px] font-normal text-[#747C76]">
                    <span className="font-semibold text-[#171A18]">{post.authorName}</span> ·{" "}
                    {post.communityName} · {post.timeAgo}
                  </p>
                  <p className="mt-1 text-[15px] font-normal text-[#171A18]">{post.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "Projects" && (
        <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2">
          {DEMO_PROJECTS.map((project) => (
            <div key={project.id} className="border-b border-r border-[#E5E9E6] p-5">
              <span className="border border-[#DCEFB4] bg-[#F0FBD9] px-2 py-0.5 text-[12px] font-normal text-[#171A18]">
                {project.status}
              </span>
              <h3 className="mt-3 text-[16px] font-semibold text-[#171A18]">{project.title}</h3>
              <p className="mt-1 text-[13px] font-normal text-[#58605A]">{project.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "Saved" && (
        <div className="border border-[#E5E9E6] bg-white">
          <h2 className="border-b border-[#E5E9E6] px-5 py-3.5 text-[15px] font-semibold text-[#171A18]">
            Saved items ({savedIds.length})
          </h2>
          <div className="divide-y divide-[#E5E9E6]">
            {savedJobs.map((job) => (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="flex items-center justify-between p-4 hover:bg-[#F7F8F7]"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[#171A18]">{job.title}</p>
                  <p className="text-[12px] font-normal text-[#747C76]">
                    {job.company} · {job.salary}
                  </p>
                </div>
                <span className="text-[12px] font-normal text-[#279A54]">Open</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
