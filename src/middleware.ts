import { NextResponse, type NextRequest } from "next/server";

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

async function verifyAdminToken(token: string): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encodedPayload));
  const expected = toBase64Url(new Uint8Array(sig));
  if (expected !== signature) return false;
  try {
    const payload = JSON.parse(fromBase64Url(encodedPayload)) as { unlocked?: boolean; exp?: number };
    return payload.unlocked === true && Number(payload.exp ?? 0) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

async function verifySessionTokenEdge(token: string): Promise<{ userId: string; email: string; exp: number } | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encodedPayload));
  const expected = toBase64Url(new Uint8Array(sig));
  if (expected !== signature) return null;
  try {
    const payload = JSON.parse(fromBase64Url(encodedPayload)) as {
      userId?: string;
      email?: string;
      exp?: number;
    };
    if (!payload.userId || !payload.email || Number(payload.exp ?? 0) <= Math.floor(Date.now() / 1000)) return null;
    return { userId: payload.userId, email: payload.email, exp: Number(payload.exp) };
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const sessionToken = request.cookies.get("gee_session")?.value;
  const session = sessionToken ? await verifySessionTokenEdge(sessionToken) : null;

  const isAuthPage = path.startsWith("/login") || path.startsWith("/signup");
  const isApiAuth = path.startsWith("/api/auth");
  const isPublic = path === "/" || isAuthPage || isApiAuth || path.startsWith("/_next") || path.startsWith("/api/admin/unlock");
  const isDashboardArea = path.startsWith("/consumer") || path.startsWith("/producer") || path.startsWith("/investor") || path.startsWith("/wallet") || path.startsWith("/settings") || path.startsWith("/admin");
  if (!session && isDashboardArea) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (path.startsWith("/admin") && !path.startsWith("/admin-access")) {
    const adminToken = request.cookies.get("gee_admin")?.value;
    const unlocked = adminToken ? await verifyAdminToken(adminToken) : false;
    if (!unlocked) {
      const url = new URL("/admin-access", request.url);
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
  }

  if (isPublic) return NextResponse.next({ request });
  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/consumer/:path*",
    "/producer/:path*",
    "/investor/:path*",
    "/wallet/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/admin-access/:path*",
    "/api/admin/:path*",
  ],
};
