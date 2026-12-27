import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { z } from "zod";
import { Errors } from "../../utils/errors";

export interface VerifiedTokenIdentity {
  userId: string;
  email?: string;
}

export interface JwtVerifier {
  verifyAccessToken(token: string): Promise<VerifiedTokenIdentity>;
}

const claimsSchema = z.object({
  sub: z.string().uuid("Token subject must be a valid UUID"),
  email: z.string().email().optional(),
  role: z.string().optional(),
});

export interface SupabaseJwtVerifierOptions {
  supabaseUrl: string;
  jwksUrl: string;
  jwtSecret?: string;
}

/**
 * Verifies Supabase Auth JWTs cryptographically using remote JWKS (and optional HS256 secret fallback).
 * Rejects expired tokens, wrong issuers, wrong audiences, and unsigned/malformed tokens.
 */
export class SupabaseJwtVerifier implements JwtVerifier {
  private readonly expectedIssuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;
  private readonly secretKey: Uint8Array | null;

  constructor(options: SupabaseJwtVerifierOptions) {
    this.expectedIssuer = `${options.supabaseUrl.replace(/\/+$/, "")}/auth/v1`;
    this.jwks = createRemoteJWKSet(new URL(options.jwksUrl));
    this.secretKey = options.jwtSecret
      ? new TextEncoder().encode(options.jwtSecret)
      : null;
  }

  async verifyAccessToken(token: string): Promise<VerifiedTokenIdentity> {
    if (!token || token.split(".").length !== 3) {
      throw Errors.unauthorized("Invalid or malformed access token");
    }

    let payload: JWTPayload;
    try {
      const verifyOptions = {
        issuer: this.expectedIssuer,
        audience: "authenticated",
      };

      const verified = this.secretKey
        ? await jwtVerify(token, this.secretKey, verifyOptions).catch(() =>
            jwtVerify(token, this.jwks, verifyOptions),
          )
        : await jwtVerify(token, this.jwks, verifyOptions);

      payload = verified.payload;
    } catch {
      throw Errors.unauthorized("Invalid or expired access token");
    }

    const parsed = claimsSchema.safeParse(payload);
    if (!parsed.success) {
      throw Errors.unauthorized("Token claims are invalid");
    }

    return {
      userId: parsed.data.sub,
      email: parsed.data.email,
    };
  }
}
