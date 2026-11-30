import { NextResponse } from "next/server";
import { PROFILE, STATS_FALLBACK } from "@/data/profile";

export const dynamic = "force-dynamic";

const UPSTREAM_REVALIDATE = 300; // 5 minutes
const USERNAME = "mayankcodes-dev";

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
    platforms: STATS_FALLBACK.dsaPlatforms as Record<string, number>,
  },
  github: {
    totalContributions: STATS_FALLBACK.githubTotalContributions,
    profileUrl: PROFILE.links.github,
  },
};

type DsaStats = typeof FB.dsa;

/* ── Helpers ───────────────────────────────────────────────────────── */
function parseNum(s: string | undefined): number | null {
  if (!s) return null;
  const n = parseInt(s.replace(/,/g, ""), 10);
  return isNaN(n) ? null : n;
}

function computeStreaks(dates: Set<string>): { currentStreak: number; maxStreak: number } {
  if (dates.size === 0) {
    return {
      currentStreak: FB.dsa.currentStreak,
      maxStreak: FB.dsa.maxStreak,
    };
  }

  const sorted = Array.from(dates).sort();
  let maxStreak = 0;
  let run = 0;
  let prevMs: number | null = null;

  for (const d of sorted) {
    const ms = Date.parse(`${d}T00:00:00Z`);
    run = prevMs !== null && ms - prevMs === 86_400_000 ? run + 1 : 1;
    if (run > maxStreak) maxStreak = run;
    prevMs = ms;
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const yesterdayStr = new Date(Date.now() - 86_400_000).toISOString().split("T")[0];
  let cursor = dates.has(todayStr)
    ? Date.parse(`${todayStr}T00:00:00Z`)
    : dates.has(yesterdayStr)
    ? Date.parse(`${yesterdayStr}T00:00:00Z`)
    : null;

  let currentStreak = 0;
  while (cursor !== null) {
    const ds = new Date(cursor).toISOString().split("T")[0];
    if (!dates.has(ds)) break;
    currentStreak++;
    cursor -= 86_400_000;
  }

  return { currentStreak, maxStreak };
}

/* ── Primary DSA source: official Codolio profile JSON API ─────────── */
async function fetchCodolio(): Promise<DsaStats | null> {
  try {
    const res = await fetch(
      `https://api.codolio.com/profile?userKey=${encodeURIComponent(USERNAME)}`,
      {
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "application/json",
        },
        next: { revalidate: UPSTREAM_REVALIDATE },
      }
    );
    if (!res.ok) return null;

    const json = await res.json();
    const list = json?.data?.platformProfiles?.platformProfiles;
    if (!Array.isArray(list) || list.length === 0) return null;

    let totalSolved = 0;
    let easy = 0;
    let medium = 0;
    let hard = 0;
    const platforms: Record<string, number> = {};
    const activeDates = new Set<string>();

    for (const entry of list) {
      const tqs = entry?.totalQuestionStats;
      const count = typeof tqs?.totalQuestionCounts === "number" ? tqs.totalQuestionCounts : 0;
      if (typeof entry?.platform === "string") {
        platforms[entry.platform] = count;
      }
      totalSolved += count;
      easy += typeof tqs?.easyQuestionCounts === "number" ? tqs.easyQuestionCounts : 0;
      medium += typeof tqs?.mediumQuestionCounts === "number" ? tqs.mediumQuestionCounts : 0;
      hard += typeof tqs?.hardQuestionCounts === "number" ? tqs.hardQuestionCounts : 0;

      const cal = entry?.dailyActivityStatsResponse?.submissionCalendar;
      if (cal && typeof cal === "object") {
        for (const [ts, c] of Object.entries(cal)) {
          const secs = Number(ts);
          if (Number(c) > 0 && Number.isFinite(secs)) {
            activeDates.add(new Date(secs * 1000).toISOString().split("T")[0]);
          }
        }
      }
    }

    if (totalSolved < 50) return null;

    const { currentStreak, maxStreak } = computeStreaks(activeDates);

    return {
      totalSolved,
      easy: easy || FB.dsa.easy,
      medium: medium || FB.dsa.medium,
      hard: hard || FB.dsa.hard,
      activeDays: activeDates.size || FB.dsa.activeDays,
      currentStreak,
      maxStreak,
      profileUrl: FB.dsa.profileUrl,
      codolioUrl: FB.dsa.codolioUrl,
      platforms,
    };
  } catch {
    return null;
  }
}

/* ── Secondary DSA fallback: CodEyes HTML meta/SSR scrape ──────────── */
async function fetchCodEyes(): Promise<DsaStats | null> {
  try {
    const res = await fetch(`https://codeyes.in/u/${USERNAME}`, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
          "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: UPSTREAM_REVALIDATE },
    });
    if (!res.ok) return null;

    const html = await res.text();

    // Matches both "607 problems solved" (meta description) and "Solved 607"
    const totalMatch =
      html.match(/([\d,]+)\s+problems?\s+solved/i) ??
      html.match(/Solved\s+([\d,]+)/i) ??
      html.match(/Total[^<:]*:\s*([\d,]+)/i);

    const total = parseNum(totalMatch?.[1]);
    if (!total || total < 50) return null;

    return {
      ...FB.dsa,
      totalSolved: total,
    };
  } catch {
    return null;
  }
}

/* ── GitHub live contributions (GraphQL → GitHub HTML → jogruber) ── */
async function fetchGitHubContributions(): Promise<{ total: number; source: string } | null> {
  const token = process.env.GITHUB_TOKEN?.trim();

  if (token) {
    try {
      const now = new Date();
      const from = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `query {
            user(login: "${USERNAME}") {
              contributionsCollection(
                from: "${from.toISOString()}"
                to: "${now.toISOString()}"
              ) {
                contributionCalendar { totalContributions }
              }
            }
          }`,
        }),
        next: { revalidate: UPSTREAM_REVALIDATE },
      });

      if (res.ok) {
        const json = await res.json();
        const total: number | null =
          json?.data?.user?.contributionsCollection?.contributionCalendar?.totalContributions ??
          null;
        if (typeof total === "number" && total > 0) {
          return { total, source: "github-graphql" };
        }
      }
    } catch {
      // Fall through to GitHub public contributions endpoint
    }
  }

  // Primary unauthenticated live source: GitHub's own contributions fragment
  try {
    const res = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "text/html",
      },
      next: { revalidate: UPSTREAM_REVALIDATE },
    });
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
      const total = parseNum(match?.[1]);
      if (total && total > 0) {
        return { total, source: "github-html" };
      }
    }
  } catch {
    // Fall through to jogruber mirror
  }

  // Third-tier fallback: jogruber rolling 365-day sum
  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`,
      { signal: AbortSignal.timeout(8000), next: { revalidate: UPSTREAM_REVALIDATE } }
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
      if (yearSum > 0) return { total: yearSum, source: "jogruber" };
    }

    const t = data?.total;
    if (typeof t === "number" && t > 0) return { total: t, source: "jogruber" };
    if (typeof t === "object" && t !== null && typeof t.lastYear === "number" && t.lastYear > 0) {
      return { total: t.lastYear, source: "jogruber" };
    }
    return null;
  } catch {
    return null;
  }
}

/* ── Route handler ────────────────────────────────────────────────── */
export async function GET() {
  const [codolioResult, ghResult] = await Promise.allSettled([
    fetchCodolio(),
    fetchGitHubContributions(),
  ]);

  let dsa = codolioResult.status === "fulfilled" ? codolioResult.value : null;
  let dsaSource = dsa ? "codolio" : "fallback";

  if (!dsa) {
    dsa = await fetchCodEyes();
    if (dsa) dsaSource = "codeyes";
  }

  const finalDsa = dsa ?? FB.dsa;
  const ghResolved = ghResult.status === "fulfilled" ? ghResult.value : null;
  const contributions = ghResolved?.total ?? FB.github.totalContributions;
  const githubSource = ghResolved?.source ?? "fallback";

  return NextResponse.json(
    {
      dsa: finalDsa,
      github: { totalContributions: contributions, profileUrl: FB.github.profileUrl },
      // Legacy field for backward compat with any old code reading `.leetcode`
      leetcode: finalDsa.totalSolved,
      sources: { dsa: dsaSource, github: githubSource },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    }
  );
}
