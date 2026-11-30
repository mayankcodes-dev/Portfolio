import { NextRequest, NextResponse } from "next/server";
import { projects } from "@/data/projects";

export const revalidate = 3600;

const ALLOWED_PACKAGES = new Map(
  projects
    .filter((p) => p.packageName)
    .map((p) => [p.packageName!, p.packageVersion ?? "1.0.0"])
);

export async function GET(req: NextRequest) {
  const pkg = req.nextUrl.searchParams.get("pkg")?.trim() ?? "";

  if (!ALLOWED_PACKAGES.has(pkg)) {
    return NextResponse.json({ error: "Unknown package" }, { status: 400 });
  }

  const fallbackVersion = ALLOWED_PACKAGES.get(pkg)!;

  const [metaRes, dlRes] = await Promise.allSettled([
    fetch(`https://registry.npmjs.org/${encodeURIComponent(pkg)}/latest`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate },
      headers: { Accept: "application/json" },
    }),
    fetch(`https://api.npmjs.org/downloads/point/last-month/${encodeURIComponent(pkg)}`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate },
      headers: { Accept: "application/json" },
    }),
  ]);

  let version = fallbackVersion;
  let downloadsMonthly: number | null = null;

  if (metaRes.status === "fulfilled" && metaRes.value.ok) {
    try {
      const json = await metaRes.value.json();
      if (typeof json?.version === "string" && json.version.trim()) {
        version = json.version.trim();
      }
    } catch {
      // Keep fallback version
    }
  }

  if (dlRes.status === "fulfilled" && dlRes.value.ok) {
    try {
      const json = await dlRes.value.json();
      if (typeof json?.downloads === "number") {
        downloadsMonthly = json.downloads;
      }
    } catch {
      // Ignore downloads failure
    }
  }

  return NextResponse.json(
    { packageName: pkg, version, downloadsMonthly },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${revalidate}, stale-while-revalidate=600`,
      },
    }
  );
}
