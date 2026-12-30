"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlusIcon, SearchIcon, XIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useToast } from "@/components/ui/toast";
import { rafterApi, type CommunityDto } from "@/lib/api";
import { DEMO_COMMUNITIES } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const COMMUNITY_FILTERS = ["All", "Tech", "Career", "Design", "Founders"] as const;

export default function CommunitiesPage() {
  const { apiStatus, joinedCommunityIds, toggleJoinCommunity } = useRafterDemo();
  const { showToast } = useToast();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof COMMUNITY_FILTERS)[number]>("All");
  const [remoteCommunities, setRemoteCommunities] = useState<CommunityDto[]>([]);
  const [customCommunities, setCustomCommunities] = useState<CommunityDto[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<string>("Tech");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (apiStatus !== "connected") return;
    let active = true;
    rafterApi.communities
      .list({ limit: 30 })
      .then((res) => {
        if (active) setRemoteCommunities(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiStatus]);

  const usingRemote = apiStatus === "connected" && remoteCommunities.length > 0;
  const displayList = usingRemote
    ? [...customCommunities, ...remoteCommunities].map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        category: c.category,
        description: c.description,
        meta: `${c.memberCount.toLocaleString()} members`,
        joined: c.isJoined || joinedCommunityIds.includes(c.id),
        isRemote: true,
      }))
    : DEMO_COMMUNITIES.map((c) => ({
        id: c.id,
        slug: c.id,
        name: c.name,
        category: c.category,
        description: c.description,
        meta: `${c.membersLabel} · ${c.newPostsCount} new posts`,
        joined: joinedCommunityIds.includes(c.id),
        isRemote: false,
      }));

  const filtered = displayList.filter((c) => {
    const matchesFilter =
      filter === "All" || c.category.toLowerCase() === filter.toLowerCase();
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);
    return matchesFilter && matchesQuery;
  });

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const res = await rafterApi.communities.create({
        name: newName.trim(),
        category: newCategory,
        description: newDesc.trim() || "A new RAFTER community space.",
      });
      setCustomCommunities((prev) => [res.data, ...prev]);
      setNewName("");
      setNewDesc("");
      setModalOpen(false);
      showToast(`Created ${res.data.name}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not create community", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleJoin(item: (typeof displayList)[number]) {
    toggleJoinCommunity(item.id);
    if (!item.isRemote) return;
    try {
      const res = item.joined
        ? await rafterApi.communities.leave(item.slug)
        : await rafterApi.communities.join(item.slug);
      setRemoteCommunities((prev) =>
        prev.map((c) => (c.id === item.id ? res.data : c)),
      );
      showToast(res.data.isJoined ? `Joined ${item.name}` : `Left ${item.name}`);
    } catch {
      toggleJoinCommunity(item.id);
      showToast("Could not update membership", "error");
    }
  }

  return (
    <div className="mx-auto flex max-w-[1040px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E9E6] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#171A18]">
            Communities
          </h1>
          <p className="mt-1 text-[14px] font-normal text-[#58605A]">
            Join topic-focused groups for feedback, jobs, and collaboration.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-9 items-center gap-2 rounded-none bg-[#B7F34A] px-4 text-[13px] font-normal text-[#171A18] transition-[background-color] duration-150 hover:bg-[#A5E83A]"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Create community</span>
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative max-w-lg">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search communities..."
            aria-label="Search communities"
            className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white pl-10 pr-4 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {COMMUNITY_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`h-8 shrink-0 rounded-none border px-3.5 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                filter === f
                  ? "border-[#171A18] bg-[#171A18] text-white"
                  : "border-[#DCE2DE] bg-white text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
        {filtered.map((community) => (
          <article
            key={community.id}
            className="flex flex-col justify-between gap-4 p-5 transition-[background-color] duration-150 hover:bg-[#F7F8F7] sm:flex-row sm:items-center"
          >
            <Link
              href={`/communities/${community.slug}`}
              className="flex min-w-0 flex-1 items-center gap-4"
            >
              <UserAvatar
                name={community.name}
                size="md"
                tone={community.category === "Design" ? "purple" : "blue"}
              />
              <div className="min-w-0">
                <h2 className="truncate text-[16px] font-semibold text-[#171A18]">
                  {community.name}
                </h2>
                <p className="mt-0.5 text-[13px] font-normal text-[#747C76] tabular-nums">
                  {community.meta}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleToggleJoin(community)}
                className={`h-9 rounded-none border px-4 text-[13px] font-normal transition-[background-color,border-color,color] duration-150 ${
                  community.joined
                    ? "border-[#DCEFB4] bg-[#F0FBD9] text-[#171A18]"
                    : "border-[#171A18] bg-[#171A18] text-white hover:bg-[#252A27]"
                }`}
              >
                {community.joined ? "Joined" : "Join"}
              </button>
              <Link
                href={`/communities/${community.slug}`}
                className="inline-flex h-9 items-center rounded-none border border-[#DCE2DE] bg-white px-4 text-[13px] font-normal text-[#171A18] hover:bg-[#EEF1EF]"
              >
                Open
              </Link>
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
              <h2 className="text-[16px] font-semibold text-[#171A18]">Create community</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="mt-4 flex flex-col gap-3.5">
              <div>
                <label htmlFor="comm-name" className="mb-1 block text-[13px] font-normal text-[#171A18]">
                  Community name
                </label>
                <input
                  id="comm-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. AI Builders India"
                  className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white px-3.5 text-[14px] focus:border-[#171A18] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="comm-cat" className="mb-1 block text-[13px] font-normal text-[#171A18]">
                  Category
                </label>
                <select
                  id="comm-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="h-10 w-full rounded-none border border-[#DCE2DE] bg-white px-3 text-[14px]"
                >
                  <option value="Tech">Tech</option>
                  <option value="Career">Career</option>
                  <option value="Design">Design</option>
                  <option value="Founders">Founders</option>
                </select>
              </div>
              <div>
                <label htmlFor="comm-desc" className="mb-1 block text-[13px] font-normal text-[#171A18]">
                  Description
                </label>
                <textarea
                  id="comm-desc"
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What brings members together?"
                  className="w-full rounded-none border border-[#DCE2DE] bg-white px-3.5 py-2.5 text-[14px] focus:border-[#171A18] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="h-10 rounded-none bg-[#B7F34A] px-5 text-[14px] font-normal text-[#171A18] hover:bg-[#A5E83A] disabled:opacity-50"
              >
                {creating ? "Creating…" : "Create community"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
