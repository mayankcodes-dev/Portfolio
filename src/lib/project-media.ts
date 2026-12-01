/**
 * Shared project media resolution helpers.
 * Any project with a bundled preview/logo image renders that static asset directly
 * without fetching a live screenshot; linked projects without a bundled image
 * fetch a live website screenshot and fall back to tech-stack placeholders.
 */

export const STATIC_LOGO_PROJECT_IDS = new Set(["flight-shield", "rakshak"]);

export type ProjectMediaStage = "live" | "preview" | "placeholder";

export function isStaticLogoProject(projectId?: string): boolean {
  return Boolean(projectId && STATIC_LOGO_PROJECT_IDS.has(projectId));
}

export function isTransparentLogoMedia(projectId?: string, src?: string): boolean {
  if (projectId === "flight-shield") return true;
  return Boolean(src && src.toLowerCase().endsWith(".svg"));
}

export function isDarkBadgeMedia(projectId?: string, src?: string): boolean {
  return projectId === "rakshak" || Boolean(src && src.includes("rakshak-logo"));
}

export function buildLiveScreenshotUrl(link: string, waitSeconds = 7): string {
  const cleanUrl = link.trim();
  return `https://image.thum.io/get/width/1200/crop/750/wait/${waitSeconds}/noanimate/${cleanUrl}`;
}

export function buildMicrolinkScreenshotUrl(
  link: string,
  attempt = 0,
  waitForTimeout = 8000,
): string {
  const base = `https://api.microlink.io?url=${encodeURIComponent(
    link,
  )}&screenshot=true&meta=false&embed=screenshot.url&waitUntil=networkidle0&waitForTimeout=${waitForTimeout}`;
  return attempt > 0 ? `${base}&_r=${attempt}` : base;
}

export function getInitialMediaStage({
  projectId,
  image,
  link,
}: {
  projectId?: string;
  image?: string;
  link?: string;
}): ProjectMediaStage {
  if (image) return "preview";
  if (isStaticLogoProject(projectId)) return "placeholder";
  if (link) return "live";
  return "placeholder";
}
