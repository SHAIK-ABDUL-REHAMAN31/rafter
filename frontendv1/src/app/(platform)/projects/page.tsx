"use client";

import { useEffect, useState } from "react";
import { PlusIcon, XIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useToast } from "@/components/ui/toast";
import { rafterApi, type ProjectDto } from "@/lib/api";
import { DEMO_PROJECTS } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

export default function ProjectsPage() {
  const { apiStatus } = useRafterDemo();
  const { showToast } = useToast();

  const [remoteProjects, setRemoteProjects] = useState<ProjectDto[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.projects
      .list({ limit: 30 })
      .then((res) => {
        if (active) setRemoteProjects(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus]);

  const usingRemote = apiStatus === "connected" && remoteProjects.length > 0;
  const items = usingRemote
    ? remoteProjects.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        description: p.description,
        status: p.status.replace("_", " "),
        ownerName: p.owner.displayName,
        skills: p.skills,
        membersCount: p.memberCount,
        requested: p.viewerRole !== null || joinedIds.includes(p.id),
        isRemote: true,
      }))
    : DEMO_PROJECTS.map((p) => ({
        id: p.id,
        slug: p.id,
        title: p.title,
        description: p.description,
        status: p.status,
        ownerName: p.ownerName,
        skills: p.skills,
        membersCount: p.membersCount,
        requested: joinedIds.includes(p.id),
        isRemote: false,
      }));

  async function handleCollaborate(item: (typeof items)[number]) {
    setJoinedIds((prev) =>
      prev.includes(item.id) ? prev : [...prev, item.id],
    );
    if (!item.isRemote) {
      showToast("Collaboration request sent", "success");
      return;
    }
    try {
      await rafterApi.projects.requestJoin(item.slug);
      showToast(`Requested to join ${item.title}`, "success");
    } catch {
      showToast("Could not send join request", "error");
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    try {
      const res = await rafterApi.projects.create({
        title: title.trim(),
        description: description.trim(),
        skills,
        repoUrl: repoUrl.trim() || null,
      });
      setRemoteProjects((prev) => [res.data, ...prev]);
      setTitle("");
      setDescription("");
      setSkillsText("");
      setRepoUrl("");
      setModalOpen(false);
      showToast("Project published", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not create project", "error");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">Projects</h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Open-source repositories, hackathon teams, and active side builds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-9 items-center gap-2 rounded-none bg-[#B7F34A] px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#A5E83A]"
        >
          <PlusIcon className="h-4 w-4" />
          <span>New project</span>
        </button>
      </div>

      <div className="grid border-l border-t border-[#E5E9E6] bg-white sm:grid-cols-2 lg:grid-cols-3">
        {items.map((project) => (
          <article
            key={project.id}
            className="flex flex-col justify-between border-b border-r border-[#E5E9E6] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <UserAvatar name={project.ownerName} size="xs" tone="ink" />
                  <span className="truncate text-[13px] font-semibold text-[#171A18]">
                    {project.ownerName}
                  </span>
                </div>
                <span className="shrink-0 border border-[#DCEFB4] bg-[#F0FBD9] px-2 py-0.5 text-[12px] font-normal text-[#171A18]">
                  {project.status}
                </span>
              </div>

              <h2 className="mt-4 text-[17px] font-semibold leading-snug text-[#171A18]">
                {project.title}
              </h2>
              <p className="mt-1.5 text-[13px] font-normal leading-relaxed text-[#58605A]">
                {project.description}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {project.skills.map((skill) => (
                  <span
                    key={skill}
                    className="border border-[#E5E9E6] bg-[#F7F8F7] px-2 py-0.5 text-[12px] font-normal text-[#58605A]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#E5E9E6] pt-3.5">
              <span className="text-[12px] font-normal text-[#747C76] tabular-nums">
                {project.membersCount} members
              </span>
              <button
                type="button"
                onClick={() => void handleCollaborate(project)}
                className={`h-8 rounded-none border px-3.5 text-[12px] font-normal transition-[background-color,border-color,color] duration-150 ${
                  project.requested
                    ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                    : "border-[#171A18] bg-[#171A18] text-white hover:bg-[#252A27]"
                }`}
              >
                {project.requested ? "Requested" : "Collaborate"}
              </button>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141715]/50 p-4"
        >
          <div className="w-full max-w-md rounded-none border border-[#E5E9E6] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h2 className="text-[16px] font-semibold text-[#171A18]">Create project</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center text-[#747C76] hover:bg-[#EEF1EF]"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="mt-4 flex flex-col gap-3">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Project title"
                className="h-10 rounded-none border border-[#DCE2DE] px-3 text-[14px]"
              />
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What are you building?"
                className="rounded-none border border-[#DCE2DE] px-3 py-2 text-[14px]"
              />
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Skills (comma-separated: React, Node.js)"
                className="h-10 rounded-none border border-[#DCE2DE] px-3 text-[14px]"
              />
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="Repository URL (optional)"
                className="h-10 rounded-none border border-[#DCE2DE] px-3 text-[14px]"
              />
              <button
                type="submit"
                disabled={creating}
                className="h-10 rounded-none bg-[#B7F34A] text-[14px] text-[#171A18] hover:bg-[#A5E83A] disabled:opacity-50"
              >
                {creating ? "Publishing…" : "Publish project"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
