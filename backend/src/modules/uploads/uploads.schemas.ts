import { UploadPurpose } from "@prisma/client";
import { z } from "zod";

export const PURPOSE_RULES: Record<
  UploadPurpose,
  {
    maxBytes: number;
    mimeToExtensions: Record<string, string[]>;
  }
> = {
  AVATAR: {
    maxBytes: 5 * 1024 * 1024,
    mimeToExtensions: {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
    },
  },
  COVER: {
    maxBytes: 8 * 1024 * 1024,
    mimeToExtensions: {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
    },
  },
  POST_MEDIA: {
    maxBytes: 10 * 1024 * 1024,
    mimeToExtensions: {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
      "image/gif": ["gif"],
    },
  },
  COMPANY_LOGO: {
    maxBytes: 5 * 1024 * 1024,
    mimeToExtensions: {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
    },
  },
  RESUME: {
    maxBytes: 10 * 1024 * 1024,
    mimeToExtensions: {
      "application/pdf": ["pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
    },
  },
  MESSAGE_ATTACHMENT: {
    maxBytes: 10 * 1024 * 1024,
    mimeToExtensions: {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
      "application/pdf": ["pdf"],
    },
  },
};

export function extractSafeExtension(fileName: string): string | null {
  const base = fileName.trim().split(/[/\\]/).pop() ?? "";
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === base.length - 1) return null;
  const ext = base.slice(dotIdx + 1).toLowerCase();
  return /^[a-z0-9]{2,10}$/.test(ext) ? ext : null;
}

export const presignUploadSchema = z
  .object({
    purpose: z.nativeEnum(UploadPurpose),
    fileName: z.string().trim().min(3).max(160),
    mimeType: z.string().trim().toLowerCase().min(3).max(120),
    sizeBytes: z.number().int().min(1, "sizeBytes must be greater than 0"),
  })
  .strict()
  .superRefine((data, ctx) => {
    const rule = PURPOSE_RULES[data.purpose];
    if (data.sizeBytes > rule.maxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sizeBytes"],
        message: `File exceeds maximum size of ${rule.maxBytes} bytes for ${data.purpose}`,
      });
    }

    const allowedExts = rule.mimeToExtensions[data.mimeType];
    if (!allowedExts) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mimeType"],
        message: `Unsupported mimeType '${data.mimeType}' for ${data.purpose}`,
      });
      return;
    }

    const ext = extractSafeExtension(data.fileName);
    if (!ext || !allowedExts.includes(ext)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fileName"],
        message: `File extension must match ${data.mimeType} (${allowedExts.join(", ")})`,
      });
    }
  });

export const completeUploadSchema = z
  .object({
    uploadId: z.string().uuid("uploadId must be a valid UUID"),
  })
  .strict();

export const uploadIdParamSchema = z
  .object({
    uploadId: z.string().uuid("uploadId must be a valid UUID"),
  })
  .strict();
