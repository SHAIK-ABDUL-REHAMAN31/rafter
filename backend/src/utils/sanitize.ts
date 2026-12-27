import { z } from "zod";

const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9._-]{1,28}[a-z0-9])$/;
const HTML_TAG_REGEX = /<[^>]*>/;

/**
 * Normalizes a username to trimmed lowercase.
 */
export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

/**
 * Returns true if the input contains HTML-like tags.
 */
export function containsHtmlTag(value: string): boolean {
  return HTML_TAG_REGEX.test(value);
}

/**
 * Zod helper for plain-text strings that forbid HTML tags.
 */
export function safePlainText(minLen: number, maxLen: number, fieldName: string) {
  return z
    .string()
    .trim()
    .min(minLen, `${fieldName} must be at least ${minLen} characters`)
    .max(maxLen, `${fieldName} cannot exceed ${maxLen} characters`)
    .refine((val) => !containsHtmlTag(val), `${fieldName} cannot contain HTML tags`);
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .refine(
    (val) => USERNAME_REGEX.test(val),
    "Username must be 3-30 characters using lowercase letters, numbers, '.', '_' or '-'",
  );

export const safeWebsiteUrlSchema = z
  .string()
  .trim()
  .max(255, "Website URL cannot exceed 255 characters")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Website URL must use http:// or https://");
