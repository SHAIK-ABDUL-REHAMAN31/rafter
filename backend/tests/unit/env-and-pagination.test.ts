import { describe, expect, it } from "vitest";
import { parseEnv } from "../../src/config/env";
import {
  buildPaginatedResult,
  decodeCursor,
  encodeCursor,
  paginationQuerySchema,
} from "../../src/utils/pagination";
import {
  containsHtmlTag,
  normalizeUsername,
  safeWebsiteUrlSchema,
  usernameSchema,
} from "../../src/utils/sanitize";

describe("Environment Configuration (Phase 1)", () => {
  it("parses valid configuration and derives default JWKS URL", () => {
    const cfg = parseEnv({
      NODE_ENV: "production",
      PORT: "4000",
      FRONTEND_ORIGIN: "https://rafter.com, https://www.rafter.com",
      SUPABASE_URL: "https://proj.supabase.co/",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/rafter",
    });

    expect(cfg.isProduction).toBe(true);
    expect(cfg.allowedOrigins).toEqual(["https://rafter.com", "https://www.rafter.com"]);
    expect(cfg.supabaseUrl).toBe("https://proj.supabase.co");
    expect(cfg.supabaseJwksUrl).toBe("https://proj.supabase.co/auth/v1/.well-known/jwks.json");
  });

  it("rejects wildcard CORS origin and invalid DATABASE_URL", () => {
    expect(() =>
      parseEnv({
        FRONTEND_ORIGIN: "*",
        SUPABASE_URL: "https://proj.supabase.co",
        DATABASE_URL: "mysql://invalid",
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});

describe("Cursor Pagination & Sanitization (Phase 4)", () => {
  it("encodes and decodes opaque cursors cleanly", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const id = "11111111-1111-4111-8111-111111111111";
    const token = encodeCursor(now, id);
    const decoded = decodeCursor(token);
    expect(decoded.createdAt.toISOString()).toBe(now.toISOString());
    expect(decoded.id).toBe(id);
  });

  it("rejects tampered pagination cursors", () => {
    expect(() => decodeCursor("not-a-valid-cursor")).toThrow(/Invalid pagination cursor/);
  });

  it("enforces default limit 20, max limit 50, and hasMore lookahead", () => {
    expect(paginationQuerySchema.parse({}).limit).toBe(20);
    expect(() => paginationQuerySchema.parse({ limit: 51 })).toThrow();

    const rows = [
      { id: "11111111-1111-4111-8111-111111111111", createdAt: new Date("2026-01-01T00:00:02Z") },
      { id: "22222222-2222-4222-8222-222222222222", createdAt: new Date("2026-01-01T00:00:01Z") },
      { id: "33333333-3333-4333-8333-333333333333", createdAt: new Date("2026-01-01T00:00:00Z") },
    ];
    const page = buildPaginatedResult(rows, 2);
    expect(page.data).toHaveLength(2);
    expect(page.page.hasMore).toBe(true);
    expect(page.page.nextCursor).toBeTypeOf("string");
  });

  it("normalizes usernames and rejects HTML tags and unsafe URLs", () => {
    expect(normalizeUsername("  John_Doe.1 ")).toBe("john_doe.1");
    expect(usernameSchema.parse("  Alex_Builder ")).toBe("alex_builder");
    expect(() => usernameSchema.parse("ab")).toThrow();
    expect(containsHtmlTag("<script>alert(1)</script>")).toBe(true);
    expect(() => safeWebsiteUrlSchema.parse("javascript:alert(1)")).toThrow();
    expect(safeWebsiteUrlSchema.parse("https://rafter.com")).toBe("https://rafter.com");
  });
});
