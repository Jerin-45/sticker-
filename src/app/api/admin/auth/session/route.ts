import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailAllowlist } from "@/lib/firebase";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifyAdminSessionToken(token);
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      email: session?.email ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string; isDemo?: boolean };
    const email = (body.email ?? "").trim().toLowerCase();
    const allowlist = getAdminEmailAllowlist();

    if (!email || !allowlist.includes(email)) {
      return NextResponse.json(
        { error: "This account does not have admin access." },
        { status: 403 }
      );
    }

    const isProd = process.env.NODE_ENV === "production";
    const isMockMode = process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false";

    if (isProd && body.isDemo) {
      return NextResponse.json(
        { error: "One-click demo login is disabled in production." },
        { status: 403 }
      );
    }

    if (!isMockMode && body.isDemo) {
      return NextResponse.json(
        { error: "Demo login is disabled when live authentication is active." },
        { status: 403 }
      );
    }

    if (!body.isDemo) {
      if (isProd && isMockMode) {
        const expected = process.env.ADMIN_ACCESS_PASSWORD;
        if (!expected || body.password !== expected) {
          return NextResponse.json(
            {
              error: expected
                ? "Invalid admin credentials."
                : "Admin production password is not configured. Configure Firebase Auth or ADMIN_ACCESS_PASSWORD.",
            },
            { status: 401 }
          );
        }
      } else if (!body.password || body.password.length < 6) {
        return NextResponse.json(
          { error: "Invalid credentials." },
          { status: 401 }
        );
      }
    }

    const token = await createAdminSessionToken(email);
    const res = NextResponse.json({ authenticated: true, email });
    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to create session." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
