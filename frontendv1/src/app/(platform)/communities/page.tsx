"use client";

import Link from "next/link";
import { useState } from "react";
import { PlusIcon, SearchIcon } from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { DEMO_COMMUNITIES, type DemoCommunity } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const COMMUNITY_FILTERS = ["All", "Tech", "Career", "Design", "Founders"] as const;

export default function CommunitiesPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof COMMUNITY_FILTERS)[number]>("All");
  const [customCommunities, setCustomCommunities] = useState<DemoCommunity[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const { joinedCommunityIds, toggleJoinCommunity } = useRafterDemo();

  const allCommunities = [...customCommunities, ...DEMO_COMMUNITIES];
  const filtered = allCommunities.filter((c) => {
    const matchesFilter = filter === "All" || c.category === filter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.topics.some((t) => t.toLowerCase().includes(q));
    return matchesFilter && matchesQuery;
  });

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newName.trim()) return;
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const created: DemoCommunity = {
      id: slug || `community-${Date.now()}`,
      name: newName.trim(),
      category: "Tech",
      membersLabel: "1 member",
      newPostsCount: 1,
      description: newDesc.trim() || "A new RAFTER community space.",
      topics: ["Community", "Rafter"],
      badgeColor: "bg-[#F0FBD9] text-[#171A18]",
    };
    setCustomCommunities((prev) => [created, ...prev]);
    setNewName("");
    setNewDesc("");
    setModalOpen(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171A18] sm:text-3xl">
            Communities
          </h1>
          <p className="mt-1 text-sm text-[#747C76]">
            Connect with peers, share resources, and join focused discussions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#B7F34A] px-5 py-2.5 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Create Community</span>
        </button>
      </div>

      <div className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747C76]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search communities..."
          aria-label="Search communities"
          className="w-full rounded-full border border-[#E5E9E6] bg-white py-3 pl-11 pr-4 text-sm focus:border-[#171A18] focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {COMMUNITY_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
              filter === f
                ? "bg-[#171A18] text-white"
                : "border border-[#E5E9E6] bg-white text-[#747C76] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid gap-3.5">
        {filtered.map((community) => {
          const joined = joinedCommunityIds.includes(community.id);
          return (
            <article
              key={community.id}
              className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#E5E9E6] bg-white p-5 shadow-[0_6px_20px_rgba(20,28,22,0.04)] sm:flex-row sm:items-center"
            >
              <Link href={`/communities/${community.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <UserAvatar
                  name={community.name}
                  size="md"
                  tone="soft"
                  className={`rounded-2xl ${community.badgeColor}`}
                />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-[#171A18]">{community.name}</h2>
                  <p className="text-xs text-[#747C76]">
                    {community.membersLabel} · {community.newPostsCount} new posts
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleJoinCommunity(community.id)}
                  className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                    joined
                      ? "border border-[#B7F34A] bg-[#F0FBD9] text-[#171A18]"
                      : "bg-[#171A18] text-white hover:bg-[#252A27]"
                  }`}
                >
                  {joined ? "Joined ✓" : "Join"}
                </button>
                <Link
                  href={`/communities/${community.id}`}
                  className="rounded-full border border-[#E5E9E6] bg-white px-4 py-2 text-xs font-semibold text-[#171A18] hover:bg-[#EEF1EF]"
                >
                  Open
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171A18]/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-[28px] border border-[#E5E9E6] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#171A18]">Create Community</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-[#747C76] hover:text-[#171A18]"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3.5">
              <div>
                <label htmlFor="comm-name" className="mb-1 block text-xs font-semibold">
                  Community Name
                </label>
                <input
                  id="comm-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. AI Builders India"
                  className="w-full rounded-2xl border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
                />
              </div>
              <div>
                <label htmlFor="comm-desc" className="mb-1 block text-xs font-semibold">
                  Description
                </label>
                <textarea
                  id="comm-desc"
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What brings members together?"
                  className="w-full rounded-2xl border border-[#E5E9E6] bg-[#F7F8F7] px-4 py-2.5 text-sm focus:border-[#171A18] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7F34A]"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#B7F34A] px-5 py-3 text-sm font-semibold text-[#171A18] hover:bg-[#A5E83A]"
              >
                Create Community
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
