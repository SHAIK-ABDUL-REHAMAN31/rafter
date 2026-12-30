"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { rafterApi, type CommentDto } from "@/lib/api";
import { ListSkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

interface CommentSectionProps {
  postId: string;
  currentUserId?: string;
  onCountChange?: (delta: number) => void;
}

function formatTime(iso: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m`;
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function CommentSection({
  postId,
  currentUserId,
  onCountChange,
}: CommentSectionProps) {
  const { showToast } = useToast();
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommentDto | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadComments = useCallback(
    async (cursor?: string | null) => {
      if (cursor) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await rafterApi.comments.list(postId, {
          limit: 20,
          cursor: cursor ?? undefined,
        });
        setComments((prev) => (cursor ? [...prev, ...res.data] : res.data));
        setNextCursor(res.page.nextCursor);
      } catch {
        setError("Could not load comments right now.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [postId],
  );

  useEffect(() => {
    let active = true;
    rafterApi.comments
      .list(postId, { limit: 20 })
      .then((res) => {
        if (!active) return;
        setComments(res.data);
        setNextCursor(res.page.nextCursor);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError("Could not load comments right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      const res = await rafterApi.comments.create(postId, text, replyTo?.id);
      setComments((prev) => [...prev, res.data]);
      setDraft("");
      setReplyTo(null);
      onCountChange?.(1);
      showToast("Comment posted", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to post comment", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId: string) => {
    const text = editingBody.trim();
    if (!text) return;
    try {
      const res = await rafterApi.comments.update(commentId, text);
      setComments((prev) =>
        prev.map((item) => (item.id === commentId ? res.data : item)),
      );
      setEditingId(null);
      setEditingBody("");
      showToast("Comment updated", "success");
    } catch {
      showToast("Failed to update comment", "error");
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await rafterApi.comments.delete(commentId);
      setComments((prev) => prev.filter((item) => item.id !== commentId));
      onCountChange?.(-1);
      showToast("Comment deleted");
    } catch {
      showToast("Failed to delete comment", "error");
    }
  };

  const topLevel = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, CommentDto[]>();
  for (const comment of comments) {
    if (comment.parentCommentId) {
      const list = repliesByParent.get(comment.parentCommentId) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parentCommentId, list);
    }
  }

  return (
    <section className="border-t border-[#E5E9E6] bg-[#F7F8F7] px-4 py-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        {replyTo ? (
          <div className="flex items-center justify-between border-l-2 border-[#B7F34A] bg-white px-3 py-1.5 text-[12px] text-[#58605A]">
            <span className="truncate">
              Replying to @{replyTo.author.username}
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="ml-2 shrink-0 text-[#171A18] underline underline-offset-2"
            >
              Cancel
            </button>
          </div>
        ) : null}
        <div className="flex items-stretch gap-2">
          <label htmlFor={`comment-input-${postId}`} className="sr-only">
            Write a comment
          </label>
          <input
            id={`comment-input-${postId}`}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={replyTo ? "Write a reply…" : "Write a comment…"}
            className="min-w-0 flex-1 rounded-none border border-[#DCE2DE] bg-white px-3 py-2 text-[14px] text-[#171A18] placeholder:text-[#747C76] focus-visible:outline-2 focus-visible:outline-[#171A18]"
          />
          <button
            type="submit"
            disabled={!draft.trim() || submitting}
            className="shrink-0 rounded-none bg-[#B7F34A] px-4 py-2 text-[13px] text-[#141715] transition-colors duration-150 hover:bg-[#A5E83A] disabled:bg-[#EEF1EF] disabled:text-[#747C76]"
          >
            {submitting ? "Sending…" : "Reply"}
          </button>
        </div>
      </form>

      <div className="mt-4">
        {loading ? (
          <ListSkeletonRows count={2} />
        ) : error ? (
          <div className="border border-[#D95757] bg-[#FFEFE8] px-3 py-2.5 text-[13px] text-[#171A18]">
            {error}{" "}
            <button
              type="button"
              onClick={() => void loadComments()}
              className="underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        ) : topLevel.length === 0 ? (
          <p className="py-2 text-[13px] text-[#58605A]">
            No comments yet. Start the thread.
          </p>
        ) : (
          <ul className="divide-y divide-[#E5E9E6] border border-[#E5E9E6] bg-white">
            {topLevel.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? [];
              const isOwner = currentUserId && comment.authorId === currentUserId;
              return (
                <li key={comment.id} className="px-3.5 py-3">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171A18] text-[12px] font-semibold text-white">
                      {comment.author.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                        <Link
                          href={`/profile/${comment.author.username}`}
                          className="font-semibold text-[#171A18] hover:underline"
                        >
                          {comment.author.displayName}
                        </Link>
                        <span className="text-[12px] text-[#58605A]">
                          @{comment.author.username} · {formatTime(comment.createdAt)}
                        </span>
                      </div>
                      {editingId === comment.id ? (
                        <div className="mt-1.5 flex gap-2">
                          <input
                            type="text"
                            value={editingBody}
                            onChange={(e) => setEditingBody(e.target.value)}
                            className="min-w-0 flex-1 rounded-none border border-[#DCE2DE] px-2.5 py-1.5 text-[13px] text-[#171A18]"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(comment.id)}
                            className="rounded-none bg-[#171A18] px-3 py-1.5 text-[12px] text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-none border border-[#DCE2DE] px-2.5 py-1.5 text-[12px] text-[#171A18]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <p className="mt-1 whitespace-pre-line break-words [overflow-wrap:anywhere] text-[14px] leading-snug text-[#171A18]">
                          {comment.body}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-3 text-[12px] text-[#58605A]">
                        <button
                          type="button"
                          onClick={() => setReplyTo(comment)}
                          className="hover:text-[#171A18]"
                        >
                          Reply
                        </button>
                        {isOwner ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(comment.id);
                                setEditingBody(comment.body);
                              }}
                              className="hover:text-[#171A18]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(comment.id)}
                              className="hover:text-[#D95757]"
                            >
                              Delete
                            </button>
                          </>
                        ) : null}
                      </div>

                      {replies.length > 0 ? (
                        <ul className="mt-3 space-y-2.5 border-l border-[#DCE2DE] pl-3">
                          {replies.map((reply) => (
                            <li key={reply.id} className="text-[13px]">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <Link
                                  href={`/profile/${reply.author.username}`}
                                  className="font-semibold text-[#171A18] hover:underline"
                                >
                                  {reply.author.displayName}
                                </Link>
                                <span className="text-[12px] text-[#58605A]">
                                  @{reply.author.username} · {formatTime(reply.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 whitespace-pre-line break-words [overflow-wrap:anywhere] text-[#171A18]">
                                {reply.body}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {nextCursor ? (
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadComments(nextCursor)}
            className="mt-3 w-full rounded-none border border-[#DCE2DE] bg-white py-2 text-[13px] text-[#171A18] transition-colors duration-150 hover:bg-[#EEF1EF]"
          >
            {loadingMore ? "Loading…" : "Load more comments"}
          </button>
        ) : null}
      </div>
    </section>
  );
}
