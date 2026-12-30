"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { rafterApi, type PostDto, type PublicProfileDto } from "@/lib/api";
import { useToast } from "@/components/ui/toast";
import { ListSkeletonRows } from "@/components/ui/skeleton";
import { StatePanel } from "@/components/ui/state-panel";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<PublicProfileDto | null>(null);
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectSent, setConnectSent] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blocking, setBlocking] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      rafterApi.profiles.getByUsername(username),
      rafterApi.profiles.getPosts(username, { limit: 15 }).catch(() => ({ data: [] })),
    ])
      .then(([profileRes, postsRes]) => {
        if (!active) return;
        setProfile(profileRes.data);
        setPosts(postsRes.data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Profile not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  const handleConnect = async () => {
    if (!profile) return;
    try {
      await rafterApi.connections.sendRequest(profile.id);
      setConnectSent(true);
      showToast(`Connection request sent to ${profile.displayName}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not send request", "error");
    }
  };

  const handleMessage = async () => {
    if (!profile) return;
    try {
      const conv = await rafterApi.messaging.createOrGetConversation([profile.id]);
      router.push(`/messages?c=${conv.data.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not open chat", "error");
    }
  };

  const handleBlock = async () => {
    if (!profile) return;
    setBlocking(true);
    try {
      await rafterApi.moderation.blockUser(profile.id);
      setBlockOpen(false);
      showToast(`Blocked @${profile.username}`);
      router.push("/home");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not block user", "error");
    } finally {
      setBlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Profile unavailable"
          description={error ?? "This account may be private or does not exist."}
          actionLabel="Back to Home"
          actionHref="/home"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <article className="rounded-none border border-[#E5E9E6] bg-white">
        <div className="h-28 w-full bg-[#EEF1EF]">
          {profile.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.coverUrl}
              alt={`${profile.displayName} cover`}
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-[#171A18] flex items-center justify-center text-[24px] font-semibold text-white">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.displayName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={connectSent}
                onClick={() => void handleConnect()}
                className="rounded-none bg-[#B7F34A] px-4 py-2 text-[13px] text-[#141715] hover:bg-[#A5E83A] disabled:bg-[#F0FBD9]"
              >
                {connectSent ? "Pending" : "Connect"}
              </button>
              <button
                type="button"
                onClick={() => void handleMessage()}
                className="rounded-none border border-[#DCE2DE] bg-white px-4 py-2 text-[13px] text-[#171A18] hover:bg-[#F7F8F7]"
              >
                Message
              </button>
              <button
                type="button"
                onClick={() => setBlockOpen(true)}
                className="rounded-none border border-[#DCE2DE] bg-white px-3 py-2 text-[13px] text-[#D95757] hover:bg-[#FFEFE8]"
              >
                Block
              </button>
            </div>
          </div>

          <h1 className="mt-3 text-[22px] font-semibold text-[#171A18]">
            {profile.displayName}
          </h1>
          <p className="text-[13px] text-[#58605A]">@{profile.username}</p>
          {profile.headline ? (
            <p className="mt-1.5 text-[14px] text-[#171A18]">{profile.headline}</p>
          ) : null}
          {profile.bio ? (
            <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed text-[#58605A]">
              {profile.bio}
            </p>
          ) : null}
          {profile.skills && profile.skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-none border border-[#E5E9E6] bg-[#F7F8F7] px-2.5 py-1 text-[12px] text-[#171A18]"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <section className="mt-5">
        <h2 className="mb-3 text-[14px] font-semibold text-[#171A18]">
          Posts ({posts.length})
        </h2>
        {posts.length === 0 ? (
          <StatePanel title="No public posts yet" />
        ) : (
          <div className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/posts/${post.id}`}
                className="block p-4 transition-colors duration-150 hover:bg-[#F7F8F7]"
              >
                <p className="whitespace-pre-line break-words [overflow-wrap:anywhere] text-[14px] leading-snug text-[#171A18]">
                  {post.body}
                </p>
                <p className="mt-2 text-[12px] text-[#58605A] tabular-nums">
                  {post.totalReactions} likes · {post.commentCount} comments
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={blockOpen}
        title={`Block @${profile.username}?`}
        description="They will no longer be able to view your posts, send messages, or connect with you."
        confirmLabel="Block user"
        destructive
        busy={blocking}
        onCancel={() => setBlockOpen(false)}
        onConfirm={() => void handleBlock()}
      />
    </div>
  );
}
