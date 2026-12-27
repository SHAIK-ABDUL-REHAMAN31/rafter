"use client";

import { useState } from "react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_PROJECTS } from "@/lib/mock-data/rafter-data";

export default function ProjectsPage() {
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  function toggleJoin(id: string) {
    setJoinedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
          Projects
        </h1>
        <p className="mt-1 text-sm text-[#747C76]">
          Collaborate on open-source repositories, hackathon teams, and side builds.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEMO_PROJECTS.map((project) => {
          const joined = joinedIds.includes(project.id);
          return (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-[24px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={project.ownerName} size="xs" tone="ink" />
                    <span className="text-[13px] font-semibold text-[#171A18]">
                      {project.ownerName}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#F0FBD9] px-2.5 py-0.5 text-[11px] font-normal text-[#171A18]">
                    {project.status}
                  </span>
                </div>

                <h2 className="mt-4 text-[19px] font-semibold leading-snug text-[#171A18]">
                  {project.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#747C76]">
                  {project.description}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {project.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[#F7F8F7] px-2.5 py-1 text-[11px] font-medium text-[#171A18]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EEF1EF] pt-3.5">
                <span className="text-xs text-[#747C76]">{project.membersCount} members</span>
                <button
                  type="button"
                  onClick={() => toggleJoin(project.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${
                    joined
                      ? "border border-[#B7F34A] bg-[#F0FBD9] text-[#279A54]"
                      : "bg-[#171A18] text-white hover:bg-[#252A27]"
                  }`}
                >
                  {joined ? "Requested ✓" : "Collaborate"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
