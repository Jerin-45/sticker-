import { NextRequest, NextResponse } from "next/server";
import { getAdminEmailAllowlist } from "@/lib/firebase";
import {
  getFirebaseAdminDiagnostics,
  isFirebaseAdminConfigured,
  verifyFirebaseAdminIdToken,
} from "@/lib/server/firebaseAdmin";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/server/session";

export const runtime = "nodejs";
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
  let body: {
    email?: string;
    password?: string;
    idToken?: string;
    isDemo?: boolean;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "ERR_INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  try {
    const isProd = process.env.NODE_ENV === "production";

    if (isProd && body.isDemo) {
      return NextResponse.json(
        {
          error: "Demo login is disabled in production.",
          code: "ERR_DEMO_LOGIN_DISABLED",
        },
        { status: 403 }
      );
    }

    // Production ALWAYS requires Firebase Auth + Admin SDK verification against `admins`
    if (isProd || isFirebaseAdminConfigured() || Boolean(body.idToken)) {
      if (body.isDemo) {
        return NextResponse.json(
          {
            error: "Demo login is disabled when Firebase Authentication is active.",
            code: "ERR_DEMO_LOGIN_DISABLED",
          },
          { status: 403 }
        );
      }

      if (!isFirebaseAdminConfigured()) {
        return NextResponse.json(
          {
            error: "Firebase Admin SDK is not configured on the server.",
            code: "ERR_FIREBASE_ADMIN_UNCONFIGURED",
            diagnostics: getFirebaseAdminDiagnostics(),
          },
          { status: 503 }
        );
      }

      if (!body.idToken) {
        return NextResponse.json(
          {
            error: "Firebase ID token is required.",
            code: "ERR_ID_TOKEN_REQUIRED",
          },
          { status: 401 }
        );
      }

      const verified = await verifyFirebaseAdminIdToken(body.idToken);
      if (!verified.ok) {
        const messageByCode = {
          ERR_FIREBASE_ADMIN_UNCONFIGURED:
            "Firebase Admin SDK is not configured on the server.",
          ERR_FIREBASE_ADMIN_INIT_FAILED:
            "Firebase Admin SDK initialization failed (check FIREBASE_PRIVATE_KEY formatting).",
          ERR_INVALID_ID_TOKEN: "Invalid or expired Firebase authentication token.",
          ERR_TOKEN_EMAIL_MISSING: "Authenticated account is missing a verified email.",
          ERR_ADMIN_DOC_NOT_FOUND:
            "This account does not have an admin record in the admins collection.",
          ERR_ADMIN_ROLE_INVALID:
            "This account does not have role='admin' in the admins collection.",
          ERR_ADMIN_INACTIVE: "This admin account is inactive (active !== true).",
        } as const;
        const status =
          verified.code === "ERR_FIREBASE_ADMIN_UNCONFIGURED" ||
          verified.code === "ERR_FIREBASE_ADMIN_INIT_FAILED"
            ? 503
            : verified.code === "ERR_INVALID_ID_TOKEN" ||
                verified.code === "ERR_TOKEN_EMAIL_MISSING"
              ? 401
              : 403;
        return NextResponse.json(
          {
            error: messageByCode[verified.code],
            code: verified.code,
          },
          { status }
        );
      }

      const token = await createAdminSessionToken(verified.email);
      const res = NextResponse.json({
        authenticated: true,
        email: verified.email,
        uid: verified.uid,
      });
      res.cookies.set(ADMIN_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isProd,
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }

    // Local development-only demo fallback (never reachable when NODE_ENV === "production")
    const email = (body.email ?? "").trim().toLowerCase();
    const allowlist = getAdminEmailAllowlist();
    if (!email || !allowlist.includes(email)) {
      return NextResponse.json(
        { error: "This account does not have admin access.", code: "ERR_DEV_NOT_ALLOWLISTED" },
        { status: 403 }
      );
    }

    if (!body.isDemo && (!body.password || body.password.length < 6)) {
      return NextResponse.json(
        { error: "Invalid credentials.", code: "ERR_DEV_INVALID_CREDENTIALS" },
        { status: 401 }
      );
    }

    const token = await createAdminSessionToken(email);
    const res = NextResponse.json({ authenticated: true, email });
    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to create admin session.", code: "ERR_SESSION_INTERNAL_ERROR" },
      { status: 500 }
    );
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
