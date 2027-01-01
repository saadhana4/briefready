import crypto from "crypto";

/**
 * Generates a cryptographically strong, URL-safe unguessable secret token.
 * Default: 32 random bytes = 256 bits of entropy.
 */
export function generateSecretToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("base64url");
}

/**
 * Computes a SHA-256 hex digest so plaintext owner and client tokens are
 * never stored in Postgres.
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * Constant-time comparison between a presented plaintext token and the stored
 * SHA-256 hex hash.
 */
export function verifyTokenHash(
  presentedToken: string | null | undefined,
  expectedHash: string | null | undefined
): boolean {
  if (!presentedToken || !expectedHash) return false;
  const presentedHash = hashToken(presentedToken.trim());
  const a = Buffer.from(presentedHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractOwnerToken(request: Request): string | null {
  const headerToken = request.headers.get("x-owner-token")?.trim();
  if (headerToken) return headerToken;
  return null;
}

export function resolveBaseUrl(request: Request): string {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const origin = request.headers.get("origin")?.trim();
  if (origin && (origin.startsWith("https://") || origin.startsWith("http://"))) {
    return origin.replace(/\/+$/, "");
  }

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "http";
  if (host) return `${proto}://${host}`;
  return "http://localhost:3000";
}

export function getClientLinkTtlHours(): number {
  const raw = process.env.CLIENT_LINK_TTL_HOURS;
  if (!raw) return 168; // 7 days
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 720) {
    return 168;
  }
  return parsed;
}
