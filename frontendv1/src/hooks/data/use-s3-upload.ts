"use client";

import { useCallback, useRef, useState } from "react";
import { rafterApi, type UploadPurpose } from "@/lib/api";

const MAX_BYTES_BY_PURPOSE: Record<UploadPurpose, number> = {
  AVATAR: 5 * 1024 * 1024,
  COVER: 8 * 1024 * 1024,
  POST_MEDIA: 10 * 1024 * 1024,
  COMPANY_LOGO: 5 * 1024 * 1024,
  RESUME: 10 * 1024 * 1024,
  MESSAGE_ATTACHMENT: 10 * 1024 * 1024,
};

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_RESUME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export interface UploadedFileResult {
  uploadId: string;
  s3Key: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string | null;
}

async function compressImageIfNeeded(file: File): Promise<File> {
  if (
    !ALLOWED_IMAGE_TYPES.has(file.type) ||
    file.type === "image/gif" ||
    file.size < 350 * 1024
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const nextName = file.name.replace(/\.[^.]+$/, ".webp");
          resolve(new File([blob], nextName, { type: "image/webp" }));
        },
        "image/webp",
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function putFileWithProgress(
  uploadUrl: string,
  file: File,
  headers: Record<string, string>,
  onProgress: (percent: number) => void,
  onAbortRef: (xhr: XMLHttpRequest | null) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onAbortRef(xhr);
    xhr.open("PUT", uploadUrl, true);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    if (!Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
      xhr.setRequestHeader("Content-Type", file.type);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      onAbortRef(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`S3 upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => {
      onAbortRef(null);
      reject(new Error("Network error while uploading file"));
    };
    xhr.onabort = () => {
      onAbortRef(null);
      reject(new Error("Upload cancelled"));
    };
    xhr.send(file);
  });
}

export function useS3Upload(purpose: UploadPurpose) {
  const [progress, setProgress] = useState<number>(0);
  const [uploading, setUploading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const cancel = useCallback(() => {
    xhrRef.current?.abort();
    xhrRef.current = null;
    setUploading(false);
    setProgress(0);
  }, []);

  const upload = useCallback(
    async (rawFile: File): Promise<UploadedFileResult> => {
      setError(null);
      const maxBytes = MAX_BYTES_BY_PURPOSE[purpose];

      const isResume = purpose === "RESUME";
      const validType = isResume
        ? ALLOWED_RESUME_TYPES.has(rawFile.type)
        : ALLOWED_IMAGE_TYPES.has(rawFile.type) ||
          purpose === "MESSAGE_ATTACHMENT";

      if (!validType) {
        const msg = isResume
          ? "Only PDF, DOC, or DOCX resumes are allowed."
          : "Unsupported file type. Choose JPEG, PNG, WebP, or GIF.";
        setError(msg);
        throw new Error(msg);
      }

      if (rawFile.size > maxBytes) {
        const msg = `File exceeds ${(maxBytes / (1024 * 1024)).toFixed(0)} MB limit.`;
        setError(msg);
        throw new Error(msg);
      }

      setUploading(true);
      setProgress(5);

      try {
        const prepared = isResume ? rawFile : await compressImageIfNeeded(rawFile);
        const presign = await rafterApi.uploads.presign({
          purpose,
          fileName: prepared.name,
          mimeType: prepared.type || "application/octet-stream",
          sizeBytes: prepared.size,
        });

        await putFileWithProgress(
          presign.data.uploadUrl,
          prepared,
          presign.data.requiredHeaders ?? {},
          setProgress,
          (xhr) => {
            xhrRef.current = xhr;
          },
        );

        await rafterApi.uploads.complete(presign.data.uploadId);

        const previewUrl = ALLOWED_IMAGE_TYPES.has(prepared.type)
          ? URL.createObjectURL(prepared)
          : null;

        return {
          uploadId: presign.data.uploadId,
          s3Key: presign.data.s3Key,
          mimeType: prepared.type,
          sizeBytes: prepared.size,
          previewUrl,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        setError(msg);
        throw err;
      } finally {
        setUploading(false);
      }
    },
    [purpose],
  );

  return { upload, cancel, progress, uploading, error };
}
