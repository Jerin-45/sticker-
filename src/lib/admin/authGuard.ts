import type { UserProfile } from "@/lib/shared";
import { getAdminEmailAllowlist } from "@/lib/firebase";

/**
 * Authorization helper for Admin Portal routes.
 *
 * Firebase Integration Note:
 * - In Demo Mode, checks the signed-in user's role & allowlist on the client.
 * - When deploying with live Firebase Auth, verify the Firebase ID token
 *   cookie server-side in Next.js middleware or Route Handlers via
 *   `firebase-admin/auth` (`verifyIdToken`) and check `decoded.admin === true`
 *   or membership in `getAdminEmailAllowlist()`.
 */
export function isAuthorizedAdmin(user: UserProfile | null): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return getAdminEmailAllowlist().includes(user.email.toLowerCase());
}
