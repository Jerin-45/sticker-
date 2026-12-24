import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { COLLECTIONS } from "@/lib/firebase/config";

export type AdminAuthDiagnosticCode =
  | "ERR_FIREBASE_ADMIN_UNCONFIGURED"
  | "ERR_FIREBASE_ADMIN_INIT_FAILED"
  | "ERR_INVALID_ID_TOKEN"
  | "ERR_TOKEN_EMAIL_MISSING"
  | "ERR_ADMIN_DOC_NOT_FOUND"
  | "ERR_ADMIN_ROLE_INVALID"
  | "ERR_ADMIN_INACTIVE";

function normalizePrivateKey(raw: string): string {
  let key = raw.trim().replace(/^['"]+|['"]+$/g, "").trim();
  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n");
  return key;
}

function getAdminCredentials() {
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || "");
  return { projectId, clientEmail, privateKey };
}

export function isFirebaseAdminConfigured(): boolean {
  const { projectId, clientEmail, privateKey } = getAdminCredentials();
  return Boolean(
    projectId &&
      clientEmail &&
      privateKey &&
      !projectId.startsWith("your_") &&
      !clientEmail.startsWith("your_") &&
      privateKey.includes("PRIVATE KEY")
  );
}

let cachedAdminApp: App | null = null;

function getAdminApp(): App | null {
  if (!isFirebaseAdminConfigured()) return null;
  if (cachedAdminApp) return cachedAdminApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedAdminApp = existing[0];
    return cachedAdminApp;
  }
  try {
    const { projectId, clientEmail, privateKey } = getAdminCredentials();
    cachedAdminApp = initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
    return cachedAdminApp;
  } catch {
    return null;
  }
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

export function getAdminFirestore(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}

export async function verifyAdminRecordInFirestore(uid: string): Promise<{
  ok: boolean;
  code?: AdminAuthDiagnosticCode;
}> {
  const db = getAdminFirestore();
  if (!db) return { ok: false, code: "ERR_FIREBASE_ADMIN_UNCONFIGURED" };

  const { projectId } = getAdminCredentials();
  const docPath = `${COLLECTIONS.admins}/${uid}`;
  const adminDoc = await db.collection(COLLECTIONS.admins).doc(uid).get();
  const data = adminDoc.data();
  const rawRole = data?.role;
  const rawActive = data?.active;

  console.info("[admin-auth] firestore admin check", {
    verifiedUid: uid,
    projectId,
    docPath,
    exists: adminDoc.exists,
    role: rawRole ?? null,
    roleType: typeof rawRole,
    active: rawActive ?? null,
    activeType: typeof rawActive,
  });

  if (!adminDoc.exists) {
    return { ok: false, code: "ERR_ADMIN_DOC_NOT_FOUND" };
  }

  const normalizedRole = typeof rawRole === "string" ? rawRole.trim() : rawRole;
  if (normalizedRole !== "admin") {
    return { ok: false, code: "ERR_ADMIN_ROLE_INVALID" };
  }
  if (rawActive !== true) {
    return { ok: false, code: "ERR_ADMIN_INACTIVE" };
  }

  return { ok: true };
}

export async function verifyFirebaseAdminIdToken(idToken: string): Promise<
  | { ok: true; uid: string; email: string }
  | { ok: false; code: AdminAuthDiagnosticCode }
> {
  if (!isFirebaseAdminConfigured()) {
    return { ok: false, code: "ERR_FIREBASE_ADMIN_UNCONFIGURED" };
  }
  const auth = getAdminAuth();
  if (!auth) {
    return { ok: false, code: "ERR_FIREBASE_ADMIN_INIT_FAILED" };
  }

  try {
    const decoded = await auth.verifyIdToken(idToken);
    const email = (decoded.email ?? "").trim().toLowerCase();
    if (!email) {
      return { ok: false, code: "ERR_TOKEN_EMAIL_MISSING" };
    }

    const adminCheck = await verifyAdminRecordInFirestore(decoded.uid);
    if (!adminCheck.ok) {
      return { ok: false, code: adminCheck.code ?? "ERR_ADMIN_DOC_NOT_FOUND" };
    }

    return { ok: true, uid: decoded.uid, email };
  } catch {
    return { ok: false, code: "ERR_INVALID_ID_TOKEN" };
  }
}
