import { NextResponse } from "next/server";
import { PROFILE, STATS_FALLBACK } from "@/data/profile";

export const revalidate = 3600;

/* ── Fallback constants (sourced from profile.ts) ─────────────────── */
const FB = {
  dsa: {
    totalSolved: STATS_FALLBACK.dsaTotalSolved,
    easy: STATS_FALLBACK.dsaEasy,
    medium: STATS_FALLBACK.dsaMedium,
    hard: STATS_FALLBACK.dsaHard,
    activeDays: STATS_FALLBACK.dsaActiveDays,
    currentStreak: STATS_FALLBACK.dsaCurrentStreak,
    maxStreak: STATS_FALLBACK.dsaMaxStreak,
    profileUrl: PROFILE.links.codeyes,
    codolioUrl: PROFILE.links.codolio,
    platforms: STATS_FALLBACK.dsaPlatforms,
  },
  github: {
    totalContributions: STATS_FALLBACK.githubTotalContributions,
    profileUrl: PROFILE.links.github,
  },
};

/* ── Helpers ───────────────────────────────────────────────────────── */
function parseNum(s: string | undefined): number | null {
  if (!s) return null;
  const n = parseInt(s.replace(/,/g, ""), 10);
  return isNaN(n) ? null : n;
}

/* ── CodEyes SSR scrape ────────────────────────────────────────────── */
async function fetchCodEyes(): Promise<typeof FB.dsa | null> {
  try {
    const res = await fetch("https://codeyes.in/u/mayankcodes-dev", {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;

    const html = await res.text();

    const totalMatch  = html.match(/Solved\s+([\d,]+)/i) ??
                        html.match(/Total[^<:]*:\s*([\d,]+)/i);
    const easyMatch   = html.match(/Easy[^<>]*?>\s*([\d,]+)/i);
    const mediumMatch = html.match(/Medium[^<>]*?>\s*([\d,]+)/i);
    const hardMatch   = html.match(/Hard[^<>]*?>\s*([\d,]+)/i);
    const activeMatch = html.match(/Active\s+[Dd]ays[^<>]*?>\s*([\d,]+)/i);
    const streakMatch = html.match(/[Cc]urrent\s+[Ss]treak[^<>]*?>\s*([\d,]+)/i) ??
                        html.match(/Day\s+[Ss]treak[^<>]*?>\s*([\d,]+)/i);

    const total = parseNum(totalMatch?.[1]);
    // Sanity-check: reject obviously wrong parses
    if (!total || total < 50) return null;

    return {
      totalSolved:   total,
      easy:          parseNum(easyMatch?.[1])   ?? FB.dsa.easy,
      medium:        parseNum(mediumMatch?.[1]) ?? FB.dsa.medium,
      hard:          parseNum(hardMatch?.[1])   ?? FB.dsa.hard,
      activeDays:    parseNum(activeMatch?.[1]) ?? FB.dsa.activeDays,
      currentStreak: parseNum(streakMatch?.[1]) ?? FB.dsa.currentStreak,
      maxStreak:     FB.dsa.maxStreak,
      profileUrl:    FB.dsa.profileUrl,
      codolioUrl:    FB.dsa.codolioUrl,
      platforms:     FB.dsa.platforms,
    };
  } catch {
    return null;
  }
}

/* ── GitHub contributions total ───────────────────────────────────── */
async function fetchGitHubContributions(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://github-contributions-api.jogruber.de/v4/mayankcodes-dev?y=last",
      { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;
    const data = await res.json();

    const contribs: { date: string; count: number }[] = data?.contributions ?? [];
    if (contribs.length > 0) {
      const now = new Date();
      const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      const startStr = oneYearAgo.toISOString().split("T")[0];
      const endStr = now.toISOString().split("T")[0];
      const yearSum = contribs
        .filter((a) => a.date >= startStr && a.date <= endStr)
        .reduce((s, a) => s + (typeof a.count === "number" ? a.count : 0), 0);
      if (yearSum > 0) return yearSum;
    }

    // Fallback to data.total (number | { lastYear: n } | { "2025": n, "2026": n })
    const t = data?.total;
    if (typeof t === "number") return t > 0 ? t : null;
    if (typeof t === "object" && t !== null) {
      if (typeof t.lastYear === "number" && t.lastYear > 0) return t.lastYear;
      const vals = Object.values(t) as number[];
      const sum  = vals.reduce<number>((a, b) => a + (typeof b === "number" ? b : 0), 0);
      return sum > 0 ? sum : null;
    }
    return null;
  } catch {
    return null;
  }
}

/* ── Route handler ────────────────────────────────────────────────── */
export async function GET() {
  const [codeyesResult, ghResult] = await Promise.allSettled([
    fetchCodEyes(),
    fetchGitHubContributions(),
  ]);

  const dsa = (codeyesResult.status === "fulfilled" ? codeyesResult.value : null) ?? FB.dsa;
  const contributions =
    (ghResult.status === "fulfilled" && ghResult.value !== null
      ? ghResult.value
      : null) ?? FB.github.totalContributions;

  return NextResponse.json(
    {
      dsa,
      github: { totalContributions: contributions, profileUrl: FB.github.profileUrl },
      // Legacy field for backward compat with any old code reading `.leetcode`
      leetcode: dsa.totalSolved,
    },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${revalidate}, stale-while-revalidate=600`,
      },
    }
  );
}
