"use client";

import { useRef, useState } from "react";
import {
  BarChartIcon,
  GifIcon,
  ImageIcon,
  LinkIcon,
  SmileIcon,
  XIcon,
} from "@/components/ui/platform-icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useS3Upload } from "@/hooks/data/use-s3-upload";
import type { DemoPostKind, DemoPostLinkPreview, DemoPostPoll } from "@/lib/mock-data/rafter-data";
import { useRafterDemo } from "@/providers/rafter-demo-provider";

const QUICK_EMOJIS = ["🚀", "💡", "🔥", "🎯", "🙌", "✨", "📌", "👏"];
const GIF_OPTIONS = [
  { label: "Shipped it", src: "/illustrations/slide-opportunities.jpg", alt: "Launching a new project" },
  { label: "Deep focus", src: "/illustrations/slide-learn.jpg", alt: "Focused learning session" },
];

const MAX_IMAGES = 4;

interface AttachmentPreview {
  id: string;
  src: string;
  alt: string;
  upload?: { s3Key: string; mediaType: string; sizeBytes: number };
}

interface PostComposerProps {
  onPublished?: () => void;
  placeholder?: string;
  compact?: boolean;
}

export function PostComposer({
  onPublished,
  placeholder = "What's happening?",
  compact = false,
}: PostComposerProps) {
  const { apiStatus, user, addPost } = useRafterDemo();
  const s3Upload = useS3Upload("POST_MEDIA");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [focused, setFocused] = useState(false);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<DemoPostKind>("post");
  const [attachments, setAttachments] = useState<AttachmentPreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPortraitPreview, setIsPortraitPreview] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const expanded = focused || Boolean(body || attachments.length > 0 || showPoll || showLinkInput);
  const canSubmit = body.trim().length > 0;

  function resetComposer() {
    setBody("");
    setKind("post");
    setAttachments([]);
    setIsPortraitPreview(false);
    setShowGifPicker(false);
    setShowEmojiPicker(false);
    setShowPoll(false);
    setPollOptions(["", ""]);
    setShowLinkInput(false);
    setLinkUrl("");
    setError(null);
    setFocused(false);
  }

  async function processImageFiles(fileList: File[]) {
    const remainingSlots = MAX_IMAGES - attachments.length;
    if (remainingSlots <= 0) {
      setError(`You can attach up to ${MAX_IMAGES} images per post.`);
      return;
    }

    const candidates = fileList.slice(0, remainingSlots);
    for (const file of candidates) {
      if (!file.type.startsWith("image/")) {
        setError("Only image files (PNG, JPG, WebP, GIF) are supported.");
        continue;
      }
      setError(null);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const localUrl = URL.createObjectURL(file);
      setAttachments((prev) => [...prev, { id, src: localUrl, alt: file.name }]);
      setShowGifPicker(false);

      if (apiStatus === "connected") {
        try {
          const result = await s3Upload.upload(file);
          setAttachments((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    upload: {
                      s3Key: result.s3Key,
                      mediaType: result.mimeType,
                      sizeBytes: result.sizeBytes,
                    },
                  }
                : item,
            ),
          );
        } catch {
          setError("Image kept locally — S3 upload unavailable right now.");
        }
      }
    }
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length !== 1) setIsPortraitPreview(false);
      return next;
    });
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = "";
    if (files.length > 0) void processImageFiles(files);
  }

  function parseLinkPreview(rawUrl: string): DemoPostLinkPreview | undefined {
    const trimmed = rawUrl.trim();
    if (!trimmed) return undefined;
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const parsed = new URL(normalized);
      return {
        url: parsed.toString(),
        domain: parsed.hostname.replace(/^www\./, ""),
        title: parsed.pathname && parsed.pathname !== "/" ? `${parsed.hostname}${parsed.pathname}` : parsed.hostname,
      };
    } catch {
      return undefined;
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) {
      setError("Write a caption before posting.");
      return;
    }

    const cleanBody = body.trim();
    const validPollOptions = pollOptions.map((opt) => opt.trim()).filter(Boolean);
    const poll: DemoPostPoll | undefined =
      showPoll && validPollOptions.length >= 2
        ? {
            options: validPollOptions.map((label, idx) => ({
              id: `opt-${Date.now()}-${idx}`,
              label,
              votes: 0,
            })),
            endsLabel: "7 days left",
          }
        : undefined;

    const linkPreview = showLinkInput ? parseLinkPreview(linkUrl) : undefined;
    if (showLinkInput && linkUrl.trim() && !linkPreview) {
      setError("Enter a valid URL (for example https://example.com).");
      return;
    }

    const tagMap: Record<DemoPostKind, string> = {
      post: "Discussion",
      project: "Project",
      job: "Jobs",
      course: "Learn",
      community: "Community",
      event: "Event",
    };

    addPost(
      "web-developers",
      kind === "job" ? "Jobs" : kind === "course" ? "Rafter Learn" : "Web Developers",
      cleanBody,
      cleanBody,
      {
        tag: tagMap[kind],
        kind,
        images:
          attachments.length > 0
            ? attachments.map((item) => ({ src: item.src, alt: item.alt }))
            : undefined,
        linkPreview,
        poll,
        mediaUploads: attachments
          .map((item) => item.upload)
          .filter((u): u is NonNullable<AttachmentPreview["upload"]> => Boolean(u)),
      },
    );

    resetComposer();
    onPublished?.();
  }

  return (
    <form
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) void processImageFiles(files);
      }}
      className={`border-b border-[#E5E9E6] transition-[background-color] duration-150 ${
        isDragging ? "bg-[#F0FBD9]" : "bg-white"
      } ${compact ? "pt-3.5" : "pt-4"}`}
    >
      <div className="flex items-start gap-3 px-4 sm:px-5">
        <UserAvatar name={user.name} size="sm" tone="ink" className="mt-0.5 h-10 w-10 text-sm" />

        <div className="min-w-0 flex-1">
          <textarea
            rows={expanded ? 3 : 1}
            value={body}
            onFocus={() => setFocused(true)}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files).filter((f) =>
                f.type.startsWith("image/"),
              );
              if (files.length > 0) void processImageFiles(files);
            }}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError(null);
            }}
            placeholder={placeholder}
            aria-label="Post caption"
            className="w-full resize-none bg-transparent py-1.5 text-[16px] font-normal leading-[1.45] text-[#171A18] placeholder:text-[#747C76] focus:outline-none"
          />

          {/* GIF selector */}
          {showGifPicker && (
            <div className="mt-2 rounded-none border border-[#E5E9E6] bg-[#F7F8F7] p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-normal text-[#58605A]">Choose a visual clip</span>
                <button
                  type="button"
                  onClick={() => setShowGifPicker(false)}
                  aria-label="Close GIF picker"
                  className="text-[#747C76] hover:text-[#171A18]"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {GIF_OPTIONS.map((gif) => (
                  <button
                    key={gif.label}
                    type="button"
                    onClick={() => {
                      if (attachments.length >= MAX_IMAGES) {
                        setError(`You can attach up to ${MAX_IMAGES} images per post.`);
                        return;
                      }
                      setIsPortraitPreview(false);
                      setAttachments((prev) => [
                        ...prev,
                        { id: `gif-${Date.now()}`, src: gif.src, alt: gif.alt },
                      ]);
                      setShowGifPicker(false);
                    }}
                    className="overflow-hidden rounded-none border border-[#E5E9E6] bg-white text-left transition-[border-color] duration-150 hover:border-[#C5CEC8]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={gif.src} alt={gif.alt} className="h-20 w-full rounded-none object-cover" />
                    <span className="block px-2 py-1 text-[12px] font-normal text-[#171A18]">
                      {gif.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Emoji quick row */}
          {showEmojiPicker && (
            <div className="mt-2 flex flex-wrap items-center gap-1 rounded-none border border-[#E5E9E6] bg-[#F7F8F7] px-2 py-1.5">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setBody((prev) => `${prev}${prev ? " " : ""}${emoji}`);
                    setShowEmojiPicker(false);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-none text-[15px] transition-[background-color] duration-100 hover:bg-[#EEF1EF]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Poll builder */}
          {showPoll && (
            <div className="mt-2 flex flex-col gap-2 rounded-none border border-[#E5E9E6] bg-[#F7F8F7] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-normal text-[#58605A]">Poll options</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowPoll(false);
                    setPollOptions(["", ""]);
                  }}
                  className="text-[12px] font-normal text-[#747C76] hover:text-[#171A18]"
                >
                  Remove
                </button>
              </div>
              {pollOptions.map((option, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={option}
                  onChange={(e) => {
                    const next = [...pollOptions];
                    next[idx] = e.target.value;
                    setPollOptions(next);
                  }}
                  placeholder={`Option ${idx + 1}`}
                  maxLength={60}
                  className="h-9 w-full rounded-none border border-[#DCE2DE] bg-white px-3 text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:border-[#171A18] focus:outline-none"
                />
              ))}
              {pollOptions.length < 4 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((prev) => [...prev, ""])}
                  className="self-start text-[12px] font-normal text-[#171A18] hover:underline"
                >
                  + Add option
                </button>
              )}
            </div>
          )}

          {/* Link attachment */}
          {showLinkInput && (
            <div className="mt-2 flex items-center gap-2 rounded-none border border-[#DCE2DE] bg-[#F7F8F7] px-3 py-1.5">
              <LinkIcon className="h-4 w-4 shrink-0 text-[#747C76]" />
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com/project"
                aria-label="Attach URL"
                className="min-w-0 flex-1 bg-transparent text-[14px] font-normal text-[#171A18] placeholder:text-[#747C76] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setShowLinkInput(false);
                  setLinkUrl("");
                }}
                aria-label="Remove link"
                className="text-[#747C76] hover:text-[#171A18]"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-2 text-[12px] font-normal text-[#D95757]">
              {error}
            </p>
          )}
        </div>
      </div>

      {/* Edge-to-edge sharp image preview (single smart image or 2x2 grid up to 4) */}
      {attachments.length === 1 && (
        <div
          className={`relative mt-3 w-full overflow-hidden border-y border-[#E5E9E6] bg-[#F7F8F7] ${
            isPortraitPreview ? "flex justify-center" : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={attachments[0].src}
            alt={attachments[0].alt}
            onLoad={(event) => {
              const img = event.currentTarget;
              if (img.naturalWidth > 0 && img.naturalHeight / img.naturalWidth > 1.15) {
                setIsPortraitPreview(true);
              }
            }}
            className={
              isPortraitPreview
                ? "block max-h-[380px] w-auto max-w-full rounded-none object-contain"
                : "block max-h-[380px] w-full rounded-none object-cover"
            }
          />
          <button
            type="button"
            onClick={() => removeAttachment(attachments[0].id)}
            aria-label="Remove attachment"
            className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-none bg-[#171A18] text-white transition-[background-color] duration-150 hover:bg-[#252A27]"
          >
            <XIcon className="h-4 w-4" />
          </button>
          {s3Upload.uploading ? (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#EEF1EF]">
              <div
                className="h-full bg-[#B7F34A] transition-[width] duration-150"
                style={{ width: `${s3Upload.progress}%` }}
              />
            </div>
          ) : null}
        </div>
      )}

      {attachments.length > 1 && (
        <div className="relative mt-3 grid w-full grid-cols-2 gap-[2px] border-y border-[#E5E9E6] bg-[#E5E9E6]">
          {attachments.map((item) => (
            <div key={item.id} className="relative bg-[#F7F8F7]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.alt}
                className="block h-44 w-full rounded-none object-cover sm:h-52"
              />
              <button
                type="button"
                onClick={() => removeAttachment(item.id)}
                aria-label={`Remove ${item.alt}`}
                className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-[#171A18] text-white hover:bg-[#252A27]"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {s3Upload.uploading ? (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#EEF1EF]">
              <div
                className="h-full bg-[#B7F34A] transition-[width] duration-150"
                style={{ width: `${s3Upload.progress}%` }}
              />
            </div>
          ) : null}
        </div>
      )}

      {/* Toolbar */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E9E6] px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload image"
            title="Image"
            className="inline-flex h-9 w-9 items-center justify-center rounded-none text-[#58605A] transition-[background-color,color,transform] duration-150 hover:bg-[#EEF1EF] hover:text-[#171A18] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#171A18]"
          >
            <ImageIcon className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowGifPicker((v) => !v);
              setShowEmojiPicker(false);
            }}
            aria-label="Attach GIF"
            title="GIF"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-none transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
              showGifPicker
                ? "bg-[#F0FBD9] text-[#171A18]"
                : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            <GifIcon className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowEmojiPicker((v) => !v);
              setShowGifPicker(false);
            }}
            aria-label="Insert emoji"
            title="Emoji"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-none transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
              showEmojiPicker
                ? "bg-[#F0FBD9] text-[#171A18]"
                : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            <SmileIcon className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={() => setShowPoll((v) => !v)}
            aria-label="Create poll"
            title="Poll"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-none transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
              showPoll
                ? "bg-[#F0FBD9] text-[#171A18]"
                : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            <BarChartIcon className="h-[19px] w-[19px]" />
          </button>

          <button
            type="button"
            onClick={() => setShowLinkInput((v) => !v)}
            aria-label="Attach link"
            title="Link"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-none transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-[#171A18] ${
              showLinkInput
                ? "bg-[#F0FBD9] text-[#171A18]"
                : "text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]"
            }`}
          >
            <LinkIcon className="h-[19px] w-[19px]" />
          </button>

          {expanded && (
            <select
              aria-label="Post category"
              value={kind}
              onChange={(e) => setKind(e.target.value as DemoPostKind)}
              className="ml-1 h-8 rounded-none border border-[#E5E9E6] bg-[#F7F8F7] px-2 text-[12px] font-normal text-[#58605A] focus:border-[#171A18] focus:outline-none"
            >
              <option value="post">General</option>
              <option value="project">Project</option>
              <option value="course">Learning</option>
              <option value="job">Job</option>
              <option value="community">Community</option>
            </select>
          )}
        </div>

        <button
          type="submit"
          disabled={!canSubmit || s3Upload.uploading}
          className="inline-flex h-9 items-center justify-center rounded-none bg-[#B7F34A] px-5 text-[14px] font-normal text-[#171A18] transition-[background-color,opacity,transform] duration-150 hover:bg-[#A5E83A] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171A18]"
        >
          {s3Upload.uploading ? `${s3Upload.progress}%` : "Post"}
        </button>
      </div>
    </form>
  );
}
