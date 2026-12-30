"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { rafterApi, type PostDto } from "@/lib/api";
import { CommentSection } from "@/components/social/comment-section";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListSkeletonRows } from "@/components/ui/skeleton";
import { StatePanel } from "@/components/ui/state-panel";
import { useToast } from "@/components/ui/toast";

export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [post, setPost] = useState<PostDto | null>(null);
  const [meId, setMeId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      rafterApi.posts.getById(postId),
      rafterApi.profiles.getMe().catch(() => null),
    ])
      .then(([postRes, meRes]) => {
        if (!active) return;
        setPost(postRes.data);
        setMeId(meRes?.data.id);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Post not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const handleToggleLike = async () => {
    if (!post) return;
    const wasLiked = post.viewerReaction === "LIKE";
    setPost((prev) =>
      prev
        ? {
            ...prev,
            viewerReaction: wasLiked ? null : "LIKE",
            totalReactions: prev.totalReactions + (wasLiked ? -1 : 1),
          }
        : prev,
    );
    try {
      if (wasLiked) {
        await rafterApi.posts.removeReaction(post.id);
      } else {
        await rafterApi.posts.react(post.id, "LIKE");
      }
    } catch {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              viewerReaction: wasLiked ? "LIKE" : null,
              totalReactions: prev.totalReactions + (wasLiked ? 1 : -1),
            }
          : prev,
      );
      showToast("Could not update reaction", "error");
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    setDeleting(true);
    try {
      await rafterApi.posts.delete(post.id);
      showToast("Post deleted");
      router.push("/home");
    } catch {
      showToast("Could not delete post", "error");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
        <ListSkeletonRows count={3} />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <StatePanel
          title="Post not found"
          description={error ?? "This post may have been deleted or is private."}
          actionLabel="Back to Home"
          actionHref="/home"
        />
      </div>
    );
  }

  const isOwner = meId && post.authorId === meId;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link
        href="/home"
        className="text-[13px] text-[#58605A] underline-offset-2 hover:text-[#171A18] hover:underline"
      >
        ← Back to feed
      </Link>

      <article className="mt-4 rounded-none border border-[#E5E9E6] bg-white">
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <Link href={`/profile/${post.author.username}`} className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#171A18] text-[14px] font-semibold text-white">
                {post.author.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-[#171A18]">
                  {post.author.displayName}
                </p>
                <p className="truncate text-[12px] text-[#58605A]">
                  @{post.author.username} · {new Date(post.createdAt).toLocaleString()}
                </p>
              </div>
            </Link>
            {isOwner ? (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="shrink-0 rounded-none border border-[#DCE2DE] px-2.5 py-1 text-[12px] text-[#D95757] hover:bg-[#FFEFE8]"
              >
                Delete
              </button>
            ) : null}
          </div>

          <p className="mt-4 whitespace-pre-line break-words [overflow-wrap:anywhere] text-[15px] leading-relaxed text-[#171A18]">
            {post.body}
          </p>
        </div>

        {post.media.length > 0 ? (
          <div className="space-y-1 bg-[#F7F8F7]">
            {post.media.map((item) =>
              item.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={item.id}
                  src={item.url}
                  alt="Post attachment"
                  className="max-h-[560px] w-full object-contain rounded-none"
                />
              ) : null,
            )}
          </div>
        ) : null}

        <div className="flex items-center gap-6 border-t border-[#E5E9E6] px-4 py-2.5 text-[13px] text-[#58605A] tabular-nums">
          <button
            type="button"
            onClick={() => void handleToggleLike()}
            className={
              post.viewerReaction === "LIKE"
                ? "text-[#171A18] font-semibold"
                : "hover:text-[#171A18]"
            }
          >
            {post.viewerReaction === "LIKE" ? "Liked" : "Like"} ({post.totalReactions})
          </button>
          <span>{post.commentCount} comments</span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(window.location.href);
              showToast("Link copied", "success");
            }}
            className="hover:text-[#171A18]"
          >
            Share
          </button>
        </div>

        <CommentSection
          postId={post.id}
          currentUserId={meId}
          onCountChange={(delta) =>
            setPost((prev) =>
              prev
                ? { ...prev, commentCount: Math.max(0, prev.commentCount + delta) }
                : prev,
            )
          }
        />
      </article>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this post?"
        description="This action permanently removes the post from feeds."
        confirmLabel="Delete post"
        destructive
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
