"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { rafterApi, type CommunityDto } from "@/lib/api";
import { DEMO_COMMUNITIES } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { useToast } from "@/components/ui/toast";
import { StatePanel } from "@/components/ui/state-panel";
import { ListSkeletonRows } from "@/components/ui/skeleton";

export default function CommunityDetailPage() {
  const { communityId } = useParams<{ communityId: string }>();
  const { joinedCommunityIds, toggleJoinCommunity, posts } = useRafterDemo();
  const { showToast } = useToast();

  const [remote, setRemote] = useState<CommunityDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const mock = DEMO_COMMUNITIES.find((c) => c.id === communityId) ?? null;

  useEffect(() => {
    let active = true;
    rafterApi.communities
      .getById(communityId)
      .then((res) => {
        if (active) setRemote(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [communityId]);

  if (loading && !mock) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  const community = remote
    ? {
        id: remote.id,
        slug: remote.slug,
        name: remote.name,
        category: remote.category,
        description: remote.description,
        members: remote.memberCount,
        isJoined: remote.isJoined,
        isRemote: true,
      }
    : mock
      ? {
          id: mock.id,
          slug: mock.id,
          name: mock.name,
          category: mock.category,
          description: mock.description,
          members: parseInt(mock.membersLabel.replace(/[^0-9]/g, ""), 10) || 0,
          isJoined: joinedCommunityIds.includes(mock.id),
          isRemote: false,
        }
      : null;

  if (!community) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Community not found"
          description="This community does not exist or may be private."
          actionLabel="Browse Communities"
          actionHref="/communities"
        />
      </div>
    );
  }

  const communityPosts = posts.filter(
    (p) => p.communityId === community.id || p.communityId === community.slug,
  );

  const handleJoinToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (community.isRemote) {
        const res = community.isJoined
          ? await rafterApi.communities.leave(community.slug)
          : await rafterApi.communities.join(community.slug);
        setRemote(res.data);
        showToast(res.data.isJoined ? `Joined ${community.name}` : `Left ${community.name}`);
      } else {
        toggleJoinCommunity(community.id);
        showToast(community.isJoined ? `Left ${community.name}` : `Joined ${community.name}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href="/communities"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to Communities
      </Link>

      <header className="mt-4 rounded-none border border-[#E5E9E6] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] uppercase tracking-wide text-[#58605A]">
              {community.category}
            </p>
            <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#171A18]">
              {community.name}
            </h1>
            <p className="mt-1 text-[13px] text-[#58605A] tabular-nums">
              {community.members.toLocaleString()} members
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleJoinToggle()}
            className={`rounded-none px-5 py-2 text-[13px] transition-colors duration-150 ${
              community.isJoined
                ? "border border-[#DCE2DE] bg-[#F0FBD9] text-[#171A18]"
                : "bg-[#171A18] text-white hover:bg-[#2a2f2c]"
            }`}
          >
            {busy ? "Saving…" : community.isJoined ? "Joined" : "Join"}
          </button>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-[#171A18]">
          {community.description}
        </p>
      </header>

      <section className="mt-5">
        <h2 className="mb-3 text-[14px] font-semibold text-[#171A18]">
          Community posts
        </h2>
        {communityPosts.length === 0 ? (
          <StatePanel
            title="No posts in this community yet"
            description="Be the first to share a note or question with members."
            actionLabel="Go to Home feed"
            actionHref="/home"
          />
        ) : (
          <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
            {communityPosts.map((post) => (
              <Link
                key={post.id}
                href={`/posts/${post.id}`}
                className="block p-4 transition-colors duration-150 hover:bg-[#F7F8F7]"
              >
                <p className="text-[12px] text-[#58605A]">
                  {post.authorName} · {post.timeAgo}
                </p>
                <p className="mt-1 whitespace-pre-line break-words text-[14px] text-[#171A18]">
                  {post.body}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
