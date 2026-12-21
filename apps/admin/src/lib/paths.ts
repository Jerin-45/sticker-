export const ADMIN_BASE_PATH = "/admin";

export function adminPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (
    normalized === ADMIN_BASE_PATH ||
    normalized.startsWith(`${ADMIN_BASE_PATH}/`)
  ) {
    return normalized;
  }
  return `${ADMIN_BASE_PATH}${normalized}`;
}
