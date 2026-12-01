/**
 * Shared project media resolution helpers.
 * Static-logo projects render their bundled logo directly; all other linked
 * projects fetch a live screenshot first and fall back to bundled preview
 * images or tech-stack placeholders on failure.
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
  if (isStaticLogoProject(projectId)) {
    return image ? "preview" : "placeholder";
  }
  if (link) return "live";
  if (image) return "preview";
  return "placeholder";
}
