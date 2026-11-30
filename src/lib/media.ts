/**
 * Resolves a backend-provided media URL for browser rendering.
 * Absolute URLs (e.g. S3/CDN) are returned as-is; relative backend paths
 * (e.g. "/uploads/...") are routed through the Next.js backend proxy.
 */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  const normalized = trimmed.replace(/^\/+/, "");
  if (normalized.startsWith("api/backend/")) {
    return `/${normalized}`;
  }
  return `/api/backend/${normalized}`;
}
