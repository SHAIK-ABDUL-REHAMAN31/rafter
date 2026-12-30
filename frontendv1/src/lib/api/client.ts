import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ApiErrorBody } from "./types";

const DEFAULT_API_URL = "http://localhost:4000/api/v1";
const DEFAULT_TIMEOUT_MS = 8000;

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_URL;
  return base.replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code = "REQUEST_FAILED",
    requestId?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  requireAuth?: boolean;
  timeoutMs?: number;
  accessToken?: string;
}

async function resolveAccessToken(explicit?: string): Promise<string | null> {
  if (explicit) return explicit;
  if (typeof window === "undefined") return null;

  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const raw = `${getApiBaseUrl()}${normalizedPath}`;
  const isAbsolute = /^https?:\/\//i.test(raw);
  const url = isAbsolute
    ? new URL(raw)
    : new URL(
        raw,
        typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
      );

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return isAbsolute || typeof window === "undefined"
    ? url.toString()
    : `${url.pathname}${url.search}`;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const {
    body,
    query,
    requireAuth = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    accessToken,
    headers: customHeaders,
    method = "GET",
    signal: externalSignal,
    ...rest
  } = options;

  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const token = await resolveAccessToken(accessToken);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else if (requireAuth) {
    throw new ApiClientError("Authentication required", 401, "UNAUTHORIZED");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      ...rest,
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const errBody =
        typeof payload === "object" && payload !== null && "error" in payload
          ? (payload as ApiErrorBody).error
          : undefined;
      throw new ApiClientError(
        errBody?.message ?? `Request failed with status ${response.status}`,
        response.status,
        errBody?.code ?? "HTTP_ERROR",
        errBody?.requestId ?? response.headers.get("x-request-id") ?? undefined,
        errBody?.details,
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError("Request timed out", 408, "TIMEOUT");
    }
    throw new ApiClientError(
      error instanceof Error ? error.message : "Network request failed",
      0,
      "NETWORK_ERROR",
    );
  } finally {
    clearTimeout(timeout);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
