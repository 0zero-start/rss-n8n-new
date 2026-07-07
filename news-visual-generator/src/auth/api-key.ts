import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export function hashApiKey(apiKey: string, pepper: string): string {
  return createHash("sha256").update(`${pepper}:${apiKey}`).digest("hex");
}

export function readBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

export function verifyApiKey(
  token: string,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const expectedHash = env.API_KEY_HASH;
  const pepper = env.API_KEY_PEPPER;
  if (!expectedHash || !pepper) return false;

  const actual = Buffer.from(hashApiKey(token, pepper), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function requireApiKey(request: NextRequest): NextResponse | null {
  const token = readBearerToken(request);
  if (!token || !verifyApiKey(token)) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "UNAUTHORIZED",
          requestId: crypto.randomUUID()
        }
      },
      { status: 401 }
    );
  }

  return null;
}

export function requireAdminSession(request: NextRequest): NextResponse | null {
  const expected = process.env.ADMIN_SECRET;
  const actual = request.headers.get("x-admin-secret");
  if (!expected || actual !== expected) {
    return NextResponse.json(
      {
        error: {
          code: "ADMIN_SESSION_REQUIRED",
          message: "ADMIN_SESSION_REQUIRED",
          requestId: crypto.randomUUID()
        }
      },
      { status: 403 }
    );
  }

  return null;
}
