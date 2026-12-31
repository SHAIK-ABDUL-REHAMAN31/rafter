"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRightIcon,
  BadgeCheckIcon,
  LinkIcon,
} from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { useToast } from "@/components/ui/toast";
import { rafterApi } from "@/lib/api";
import type { DemoPost } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";
import { CommentSection } from "./comment-section";
import { PostActions } from "./post-actions";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function handleFromName(name: string): string {
  return `@${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`;
}

interface EdgeImageProps {
  src: string;
  alt: string;
  onOpen?: () => void;
}

/**
 * LinkedIn-style edge-to-edge sharp image (zero side padding, zero border radius).
 * Tall portrait images (9:16) and ultra-wide images scale cleanly inside #F7F8F7.
 */
function EdgePostImage({ src, alt, onOpen }: EdgeImageProps) {
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View image: ${alt}`}
      className={`mt-3 block w-full overflow-hidden border-y border-[#E5E9E6] bg-[#F7F8F7] text-left focus-visible:outline-2 focus-visible:outline-[#171A18] ${
        fitMode === "contain" ? "flex justify-center" : ""
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={(event) => {
          const img = event.currentTarget;
          if (!img.naturalWidth || !img.naturalHeight) return;
          const ratio = img.naturalHeight / img.naturalWidth;
          if (ratio > 1.15 || ratio < 0.48) {
            setFitMode("contain");
          }
        }}
        className={
          fitMode === "contain"
            ? "block max-h-[500px] w-auto max-w-full rounded-none object-contain"
            : "block max-h-[520px] w-full rounded-none object-cover"
        }
      />
    </button>
  );
}

interface FeedPostProps {
  post: DemoPost;
}

export function FeedPost({ post }: FeedPostProps) {
  const { apiStatus, userId, user, likedPostIds, toggleLikePost, savedIds, toggleSaved } =
    useRafterDemo();
  const { showToast } = useToast();
  const [selectedVote, setSelectedVote] = useState<string | null>(
    post.poll?.viewerVoteOptionId ?? null,
  );
  const [pollState, setPollState] = useState(post.poll ?? null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [localReplies, setLocalReplies] = useState<{ id: string; text: string }[]>([]);
  const [remoteCommentDelta, setRemoteCommentDelta] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const captionRef = useRef<HTMLParagraphElement | HTMLAnchorElement>(null);

  const liked = likedPostIds.includes(post.id);
  const saved = savedIds.includes(post.id);
  const isBackendPost = apiStatus === "connected" && UUID_PATTERN.test(post.id);
  const displayHandle = post.authorHandle ?? handleFromName(post.authorName);
  const totalLikes = post.likes + (liked ? 1 : 0);
  const totalComments = Math.max(0, post.comments + localReplies.length + remoteCommentDelta);

  const captionText =
    post.title && post.title !== post.body && !post.body.startsWith(post.title)
      ? `${post.title}\n${post.body}`
      : post.body;

  useEffect(() => {
    const el = captionRef.current;
    if (!el || expanded) return;

    function measureOverflow() {
      const node = captionRef.current;
      if (!node || expanded) return;
      setIsOverflowing(node.scrollHeight > node.clientHeight + 2);
    }

    measureOverflow();
    window.addEventListener("resize", measureOverflow);
    return () => window.removeEventListener("resize", measureOverflow);
  }, [captionText, expanded]);

  const activePoll = pollState ?? post.poll ?? null;
  const totalPollVotes = activePoll
    ? activePoll.options.reduce((sum, opt) => sum + opt.votes, 0) +
      (!pollState && selectedVote && !post.poll?.viewerVoteOptionId ? 1 : 0)
    : 0;

  async function handlePollVote(optionId: string) {
    if (!activePoll) return;
    const prevSelected = selectedVote;
    const prevPoll = pollState;
    setSelectedVote(optionId);

    if (isBackendPost) {
      try {
        const res = await rafterApi.posts.votePoll(post.id, optionId);
        setPollState({
          options: res.data.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            votes: opt.voteCount,
          })),
          endsLabel: res.data.endsAt
            ? `Ends ${new Date(res.data.endsAt).toLocaleDateString()}`
            : "Open poll",
          viewerVoteOptionId: res.data.viewerVoteOptionId,
        });
      } catch (err) {
        setSelectedVote(prevSelected);
        setPollState(prevPoll);
        showToast(err instanceof Error ? err.message : "Could not record vote", "error");
      }
    }
  }

  function handleReplySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = replyDraft.trim();
    if (!text) return;
    setLocalReplies((prev) => [...prev, { id: `r-${Date.now()}`, text }]);
    setReplyDraft("");
  }

  const captionClasses = `min-w-0 max-w-full whitespace-pre-line break-words [overflow-wrap:anywhere] text-[15px] font-normal leading-[1.55] text-[#171A18] ${
    expanded ? "" : "line-clamp-4"
  }`;

  return (
    <article
      id={`post-${post.id}`}
      className="min-w-0 overflow-hidden border-b border-[#E5E9E6] bg-white pt-4 pb-2.5"
    >
      {/* Author Row: Avatar + Name + Username + Timestamp */}
      <div className="flex min-w-0 items-center gap-3 px-4 sm:px-5">
        <UserAvatar
          name={post.authorName}
          size="sm"
          tone={post.kind === "job" ? "blue" : post.kind === "course" ? "purple" : "ink"}
          className="h-10 w-10 text-sm"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold leading-tight text-[#171A18]">
              {post.authorName}
            </span>
            {post.verified && (
              <BadgeCheckIcon
                className="h-4 w-4 shrink-0 text-[#279A54]"
                aria-label="Verified"
              />
            )}
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] font-normal leading-tight text-[#747C76]">
            <span className="truncate">{displayHandle}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 tabular-nums">{post.timeAgo}</span>
          </p>
        </div>
      </div>

      {/* Caption with hard wrap for long unbroken text + 4-line "... more" toggle */}
      <div className="mt-3 min-w-0 px-4 sm:px-5">
        {post.href ? (
          <Link
            ref={captionRef as React.RefObject<HTMLAnchorElement>}
            href={post.href}
            className={`block hover:text-[#252A27] ${captionClasses}`}
          >
            {captionText}
          </Link>
        ) : (
          <p
            ref={captionRef as React.RefObject<HTMLParagraphElement>}
            className={captionClasses}
          >
            {captionText}
          </p>
        )}

        {(isOverflowing || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-1 text-[13px] font-normal text-[#747C76] transition-[color] duration-150 hover:text-[#171A18] focus-visible:outline-2 focus-visible:outline-[#171A18]"
          >
            {expanded ? "Show less" : "... more"}
          </button>
        )}
      </div>

      {/* Full-bleed sharp images — ZERO side padding, ZERO border radius */}
      {post.images && post.images.length === 1 && (
        <EdgePostImage
          src={post.images[0].src}
          alt={post.images[0].alt}
          onOpen={() => setLightboxIndex(0)}
        />
      )}
      {post.images && post.images.length > 1 && (
        <div className="mt-3 grid w-full grid-cols-2 gap-[2px] border-y border-[#E5E9E6] bg-[#E5E9E6]">
          {post.images.slice(0, 4).map((img, idx) => (
            <button
              key={`${img.src}-${idx}`}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`View image ${idx + 1}: ${img.alt}`}
              className="block overflow-hidden focus-visible:outline-2 focus-visible:outline-[#171A18]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="block h-60 w-full rounded-none object-cover sm:h-72"
              />
            </button>
          ))}
        </div>
      )}

      {post.images && post.images.length > 0 && (
        <ImageLightbox
          images={post.images}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}

      {/* Link Preview */}
      {post.linkPreview && (
        <div className="mt-3 px-4 sm:px-5">
          <a
            href={post.linkPreview.url}
            target={post.linkPreview.url.startsWith("http") ? "_blank" : undefined}
            rel={post.linkPreview.url.startsWith("http") ? "noopener noreferrer" : undefined}
            className="flex items-start justify-between gap-3 rounded-none border border-[#E5E9E6] bg-[#F7F8F7] p-3.5 transition-[border-color] duration-150 hover:border-[#C5CEC8]"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[12px] font-normal text-[#747C76]">
                <LinkIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{post.linkPreview.domain}</span>
              </p>
              <p className="mt-1 truncate text-[15px] font-semibold text-[#171A18]">
                {post.linkPreview.title}
              </p>
              {post.linkPreview.description && (
                <p className="mt-0.5 line-clamp-2 text-[13px] font-normal text-[#58605A]">
                  {post.linkPreview.description}
                </p>
              )}
            </div>
            <ArrowUpRightIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#747C76]" />
          </a>
        </div>
      )}

      {/* Poll */}
      {activePoll && (
        <div className="mt-3 flex flex-col gap-2 px-4 sm:px-5">
          {activePoll.options.map((opt) => {
            const count =
              opt.votes +
              (!pollState && selectedVote === opt.id && !post.poll?.viewerVoteOptionId ? 1 : 0);
            const pct = totalPollVotes > 0 ? Math.round((count / totalPollVotes) * 100) : 0;
            const voted = Boolean(selectedVote);
            const isChoice = selectedVote === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handlePollVote(opt.id)}
                aria-pressed={isChoice}
                className={`relative flex h-10 items-center justify-between overflow-hidden rounded-none border px-3.5 text-left text-[14px] font-normal transition-[border-color] duration-150 focus-visible:outline-2 focus-visible:outline-[#171A18] ${
                  isChoice
                    ? "border-[#171A18] text-[#171A18]"
                    : "border-[#DCE2DE] text-[#171A18] hover:border-[#C5CEC8]"
                }`}
              >
                {voted && (
                  <span
                    aria-hidden="true"
                    style={{ width: `${pct}%` }}
                    className={`absolute inset-y-0 left-0 transition-[width] duration-200 ${
                      isChoice ? "bg-[#F0FBD9]" : "bg-[#EEF1EF]"
                    }`}
                  />
                )}
                <span className="relative z-10 truncate">{opt.label}</span>
                {voted && (
                  <span className="relative z-10 ml-2 shrink-0 text-[12px] text-[#58605A] tabular-nums">
                    {pct}%
                  </span>
                )}
              </button>
            );
          })}
          <p className="mt-0.5 text-[12px] font-normal text-[#747C76] tabular-nums">
            {totalPollVotes} votes · {activePoll.endsLabel}
          </p>
        </div>
      )}

      {/* Strictly 4 Actions: Like, Comment, Share, Save */}
      <div className="px-4 sm:px-5">
        <PostActions
          postId={post.id}
          likes={totalLikes}
          liked={liked}
          comments={totalComments}
          saved={saved}
          onToggleLike={() => toggleLikePost(post.id)}
          onToggleComment={() => setReplyOpen((v) => !v)}
          onToggleSave={() => toggleSaved(post.id, "POST")}
        />
      </div>

      {/* Comments: real backend CommentSection for persisted posts, inline fallback for demo */}
      {replyOpen && isBackendPost ? (
        <div className="mt-3">
          <CommentSection
            postId={post.id}
            currentUserId={userId ?? undefined}
            onCountChange={(delta) => setRemoteCommentDelta((prev) => prev + delta)}
          />
        </div>
      ) : null}

      {replyOpen && !isBackendPost && (
        <div className="mt-3 border-t border-[#E5E9E6] px-4 pt-3 sm:px-5">
          {localReplies.length > 0 && (
            <div className="mb-2.5 flex flex-col gap-2">
              {localReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="flex min-w-0 items-start gap-2.5 text-[14px] text-[#58605A]"
                >
                  <UserAvatar
                    name={user.name}
                    size="xs"
                    tone="ink"
                    className="h-7 w-7 text-[12px]"
                  />
                  <p className="min-w-0 break-words [overflow-wrap:anywhere] pt-0.5">
                    <span className="mr-1.5 font-semibold text-[#171A18]">{user.name}</span>
                    {reply.text}
                  </p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleReplySubmit} className="flex items-center gap-2.5 pb-1">
            <UserAvatar
              name={user.name}
              size="xs"
              tone="ink"
              className="h-7 w-7 text-[12px]"
            />
            <input
              type="text"
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              placeholder="Write a comment..."
              aria-label="Write a comment"
              className="h-9 min-w-0 flex-1 rounded-none border border-[#DCE2DE] bg-white px-3 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!replyDraft.trim()}
              className="inline-flex h-9 items-center justify-center rounded-none bg-[#B7F34A] px-3.5 text-[13px] font-normal text-[#171A18] transition-[background-color,opacity,transform] duration-150 hover:bg-[#A5E83A] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reply
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
