import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const localEnvPath = path.resolve(process.cwd(), ".env");
const packageEnvPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else if (fs.existsSync(packageEnvPath)) {
  dotenv.config({ path: packageEnvPath });
}

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().trim().min(1).optional());
const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.string().trim().url("SUPABASE_JWKS_URL must be a valid URL").optional(),
);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_BASE_PATH: z
      .string()
      .trim()
      .min(1)
      .refine((v) => v.startsWith("/"), "API_BASE_PATH must start with '/'")
      .default("/api/v1"),
    FRONTEND_ORIGIN: z
      .string()
      .trim()
      .min(1, "FRONTEND_ORIGIN is required")
      .default("http://localhost:3000"),
    SUPABASE_URL: z.string().trim().url("SUPABASE_URL must be a valid URL"),
    SUPABASE_JWKS_URL: optionalUrl,
    SUPABASE_ANON_KEY: optionalString,
    SUPABASE_SERVICE_ROLE_KEY: optionalString,
    SUPABASE_JWT_SECRET: optionalString,
    DATABASE_URL: z
      .string()
      .trim()
      .min(1, "DATABASE_URL is required")
      .refine(
        (v) => v.startsWith("postgres://") || v.startsWith("postgresql://"),
        "DATABASE_URL must be a PostgreSQL connection string",
      )
      .refine(
        (v) => !v.includes("[YOUR-DB-PASSWORD]"),
        "Replace [YOUR-DB-PASSWORD] in backend/.env with your real Supabase database password",
      ),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    READINESS_TIMEOUT_MS: z.coerce.number().int().min(100).max(10000).default(1500),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),
    RATE_LIMIT_MAX_READ: z.coerce.number().int().min(1).default(120),
    RATE_LIMIT_MAX_WRITE: z.coerce.number().int().min(1).default(30),
    RATE_LIMIT_MAX_STRICT: z.coerce.number().int().min(1).default(10),
    AWS_REGION: z.string().trim().min(1).default("ap-south-1"),
    S3_BUCKET_NAME: optionalString,
    S3_UPLOAD_URL_TTL_SECONDS: z.coerce.number().int().min(30).max(900).default(300),
    S3_DOWNLOAD_URL_TTL_SECONDS: z.coerce.number().int().min(30).max(3600).default(300),
    SES_ENABLED: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
    SES_FROM_EMAIL: z.preprocess(
      emptyToUndefined,
      z.string().trim().email("SES_FROM_EMAIL must be a valid email address").optional(),
    ),
    SES_CONFIGURATION_SET: optionalString,
  })
  .superRefine((data, ctx) => {
    const origins = data.FRONTEND_ORIGIN.split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    if (origins.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["FRONTEND_ORIGIN"],
        message: "FRONTEND_ORIGIN must include at least one explicit origin",
      });
    }

    if (origins.includes("*")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["FRONTEND_ORIGIN"],
        message: "Wildcard '*' origin is disallowed; specify explicit origins",
      });
    }
  });

export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  isProduction: boolean;
  port: number;
  apiBasePath: string;
  allowedOrigins: string[];
  supabaseUrl: string;
  supabaseJwksUrl: string;
  supabaseAnonKey?: string;
  supabaseServiceRoleKey?: string;
  supabaseJwtSecret?: string;
  databaseUrl: string;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
  readinessTimeoutMs: number;
  rateLimit: {
    windowMs: number;
    maxRead: number;
    maxWrite: number;
    maxStrict: number;
  };
  s3: {
    region: string;
    bucketName?: string;
    uploadUrlTtlSeconds: number;
    downloadUrlTtlSeconds: number;
  };
  ses: {
    enabled: boolean;
    region: string;
    fromEmail?: string;
    configurationSet?: string;
  };
}

/**
 * Parses and validates runtime environment configuration. Fails fast with structured details.
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const parsed = result.data;
  const normalizedSupabaseUrl = parsed.SUPABASE_URL.replace(/\/+$/, "");
  const allowedOrigins = parsed.FRONTEND_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: parsed.NODE_ENV,
    isProduction: parsed.NODE_ENV === "production",
    port: parsed.PORT,
    apiBasePath: parsed.API_BASE_PATH.replace(/\/+$/, "") || "/api/v1",
    allowedOrigins,
    supabaseUrl: normalizedSupabaseUrl,
    supabaseJwksUrl:
      parsed.SUPABASE_JWKS_URL ?? `${normalizedSupabaseUrl}/auth/v1/.well-known/jwks.json`,
    supabaseAnonKey: parsed.SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: parsed.SUPABASE_SERVICE_ROLE_KEY,
    supabaseJwtSecret: parsed.SUPABASE_JWT_SECRET,
    databaseUrl: parsed.DATABASE_URL,
    logLevel: parsed.NODE_ENV === "test" ? "silent" : parsed.LOG_LEVEL,
    readinessTimeoutMs: parsed.READINESS_TIMEOUT_MS,
    rateLimit: {
      windowMs: parsed.RATE_LIMIT_WINDOW_MS,
      maxRead: parsed.RATE_LIMIT_MAX_READ,
      maxWrite: parsed.RATE_LIMIT_MAX_WRITE,
      maxStrict: parsed.RATE_LIMIT_MAX_STRICT,
    },
    s3: {
      region: parsed.AWS_REGION,
      bucketName: parsed.S3_BUCKET_NAME,
      uploadUrlTtlSeconds: parsed.S3_UPLOAD_URL_TTL_SECONDS,
      downloadUrlTtlSeconds: parsed.S3_DOWNLOAD_URL_TTL_SECONDS,
    },
    ses: {
      enabled: Boolean(parsed.SES_ENABLED && parsed.SES_FROM_EMAIL),
      region: parsed.AWS_REGION,
      fromEmail: parsed.SES_FROM_EMAIL,
      configurationSet: parsed.SES_CONFIGURATION_SET,
    },
  };
}
