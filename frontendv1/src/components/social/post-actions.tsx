"use client";

import { useState } from "react";
import {
  BookmarkIcon,
  HeartIcon,
  MessageSquareIcon,
  ShareIcon,
} from "@/components/ui/platform-icons";

function formatCompactCount(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  }
  return String(value);
}

interface PostActionsProps {
  postId: string;
  likes: number;
  liked: boolean;
  comments: number;
  saved: boolean;
  onToggleLike: () => void;
  onToggleComment: () => void;
  onToggleSave: () => void;
}

export function PostActions({
  postId,
  likes,
  liked,
  comments,
  saved,
  onToggleLike,
  onToggleComment,
  onToggleSave,
}: PostActionsProps) {
  const [copied, setCopied] = useState(false);

  function handleShare() {
    if (typeof window !== "undefined" && navigator.clipboard) {
      const url = `${window.location.origin}/home#post-${postId}`;
      void navigator.clipboard.writeText(url).catch(() => undefined);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mt-3 grid grid-cols-4 border-t border-[#E5E9E6] pt-2 text-[12px] font-normal text-[#747C76]">
      <div className="flex justify-start">
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          aria-label={liked ? "Unlike post" : "Like post"}
          className={`inline-flex h-8 items-center gap-1.5 rounded-none px-2 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-[#171A18] ${
            liked ? "text-[#D95757]" : "hover:bg-[#FFEFE8] hover:text-[#D95757]"
          }`}
        >
          <HeartIcon filled={liked} className="h-[18px] w-[18px]" />
          <span className="tabular-nums">{formatCompactCount(likes)}</span>
        </button>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleComment}
          aria-label={`Comment (${comments})`}
          className="inline-flex h-8 items-center gap-1.5 rounded-none px-2 transition-[background-color,color] duration-150 hover:bg-[#EEF3FA] hover:text-[#171A18] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <MessageSquareIcon className="h-[18px] w-[18px]" />
          <span className="tabular-nums">{formatCompactCount(comments)}</span>
        </button>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post link"
          className="inline-flex h-8 items-center gap-1.5 rounded-none px-2 transition-[background-color,color] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18] focus-visible:outline-2 focus-visible:outline-[#171A18]"
        >
          <ShareIcon className="h-[18px] w-[18px]" />
          {copied && <span className="text-[12px] text-[#279A54]">Copied</span>}
        </button>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={saved ? "Remove saved post" : "Save post"}
          className={`inline-flex h-8 items-center justify-center rounded-none px-2 transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-[#171A18] ${
            saved
              ? "bg-[#F0FBD9] text-[#171A18]"
              : "hover:bg-[#EEF1EF] hover:text-[#171A18]"
          }`}
        >
          <BookmarkIcon filled={saved} className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
