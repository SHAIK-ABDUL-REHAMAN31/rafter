"use client";

import { useEffect } from "react";
import { XIcon } from "@/components/ui/platform-icons";

interface ImageLightboxProps {
  images: { src: string; alt: string }[];
  index: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function ImageLightbox({
  images,
  index,
  onClose,
  onNavigate,
}: ImageLightboxProps) {
  const open = index !== null && images[index] !== undefined;

  useEffect(() => {
    if (!open || index === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && images.length > 1) {
        onNavigate((index! + 1) % images.length);
      }
      if (event.key === "ArrowLeft" && images.length > 1) {
        onNavigate((index! - 1 + images.length) % images.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, index, images.length, onClose, onNavigate]);

  if (!open || index === null) return null;
  const active = images[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#141715]/90 p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image viewer"
        className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-none border border-[#58605A] bg-[#171A18] text-white transition-[background-color] duration-150 hover:bg-[#252A27]"
      >
        <XIcon className="h-5 w-5" />
      </button>

      {images.length > 1 ? (
        <button
          type="button"
          onClick={() => onNavigate((index - 1 + images.length) % images.length)}
          aria-label="Previous image"
          className="absolute left-4 top-1/2 -translate-y-1/2 rounded-none border border-[#58605A] bg-[#171A18] px-3 py-2 text-[14px] text-white hover:bg-[#252A27]"
        >
          ←
        </button>
      ) : null}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={active.src}
        alt={active.alt}
        className="max-h-[88vh] max-w-[92vw] rounded-none object-contain"
      />

      {images.length > 1 ? (
        <button
          type="button"
          onClick={() => onNavigate((index + 1) % images.length)}
          aria-label="Next image"
          className="absolute right-4 top-1/2 -translate-y-1/2 rounded-none border border-[#58605A] bg-[#171A18] px-3 py-2 text-[14px] text-white hover:bg-[#252A27]"
        >
          →
        </button>
      ) : null}

      {images.length > 1 ? (
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#171A18] px-3 py-1 text-[12px] text-white tabular-nums">
          {index + 1} / {images.length}
        </p>
      ) : null}
    </div>
  );
}
