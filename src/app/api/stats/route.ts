import { NextResponse } from "next/server";
import { PROFILE, STATS_FALLBACK } from "@/data/profile";
import { fetchWithRetry } from "@/lib/fetch-with-retry";

export const dynamic = "force-dynamic";

const UPSTREAM_REVALIDATE = 300; // 5 minutes
const USERNAME = "mayankcodes-dev";
const LKG_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12h last-known-good tolerance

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

/* ── Warm runtime Last-Known-Good (LKG) cache ─────────────────────── */
let lkgDsa: { value: DsaStats; at: number } | null = null;
let lkgGithub: { value: number; at: number } | null = null;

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

/* ── Tier 1 DSA: official Codolio profile JSON API ────────────────── */
async function fetchCodolio(): Promise<DsaStats | null> {
  try {
    const res = await fetchWithRetry(
      `https://api.codolio.com/profile?userKey=${encodeURIComponent(USERNAME)}`,
      {
        headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
        next: { revalidate: UPSTREAM_REVALIDATE },
      },
      { retries: 2, timeoutMs: 7000 }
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

/* ── Tier 2 DSA: CodEyes meta/SSR scrape ──────────────────────────── */
async function fetchCodEyes(): Promise<DsaStats | null> {
  try {
    const res = await fetchWithRetry(
      `https://codeyes.in/u/${USERNAME}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
        next: { revalidate: UPSTREAM_REVALIDATE },
      },
      { retries: 1, timeoutMs: 6000 }
    );
    if (!res.ok) return null;

    const html = await res.text();
    const totalMatch =
      html.match(/([\d,]+)\s+problems?\s+solved/i) ??
      html.match(/Solved\s+([\d,]+)/i) ??
      html.match(/Total[^<:]*:\s*([\d,]+)/i);

    const total = parseNum(totalMatch?.[1]);
    if (!total || total < 50) return null;

    return { ...FB.dsa, totalSolved: total };
  } catch {
    return null;
  }
}

/* ── Tier 3 DSA: LeetCode direct GraphQL if aggregators are down ──── */
async function fetchLeetCodeDirect(): Promise<DsaStats | null> {
  try {
    const query = `query ($username: String!) {
      matchedUser(username: $username) {
        submitStatsGlobal { acSubmissionNum { difficulty count } }
        userCalendar { streak totalActiveDays }
      }
    }`;
    const res = await fetchWithRetry(
      "https://leetcode.com/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "Mozilla/5.0",
        },
        body: JSON.stringify({ query, variables: { username: USERNAME } }),
        next: { revalidate: UPSTREAM_REVALIDATE },
      },
      { retries: 1, timeoutMs: 6000 }
    );
    if (!res.ok) return null;

    const json = await res.json();
    const ac: Array<{ difficulty: string; count: number }> =
      json?.data?.matchedUser?.submitStatsGlobal?.acSubmissionNum ?? [];
    const byDiff = Object.fromEntries(ac.map((x) => [x.difficulty, x.count]));
    const lcTotal = typeof byDiff.All === "number" ? byDiff.All : 0;
    if (lcTotal < 50) return null;

    const cal = json?.data?.matchedUser?.userCalendar;
    const baselineOtherPlatforms = Object.entries(STATS_FALLBACK.dsaPlatforms)
      .filter(([k]) => k !== "leetcode")
      .reduce((sum, [, count]) => sum + count, 0);

    return {
      ...FB.dsa,
      totalSolved: lcTotal + baselineOtherPlatforms,
      easy: byDiff.Easy ?? FB.dsa.easy,
      medium: byDiff.Medium ?? FB.dsa.medium,
      hard: byDiff.Hard ?? FB.dsa.hard,
      activeDays: cal?.totalActiveDays ?? FB.dsa.activeDays,
      currentStreak: cal?.streak ?? FB.dsa.currentStreak,
      platforms: { ...FB.dsa.platforms, leetcode: lcTotal },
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
      const res = await fetchWithRetry(
        "https://api.github.com/graphql",
        {
          method: "POST",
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
        },
        { retries: 1, timeoutMs: 7000 }
      );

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

  // Tier 2: GitHub's own contributions fragment
  try {
    const res = await fetchWithRetry(
      `https://github.com/users/${USERNAME}/contributions`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        next: { revalidate: UPSTREAM_REVALIDATE },
      },
      { retries: 2, timeoutMs: 7000 }
    );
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

  // Tier 3: jogruber rolling 365-day sum
  try {
    const res = await fetchWithRetry(
      `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`,
      { next: { revalidate: UPSTREAM_REVALIDATE } },
      { retries: 2, timeoutMs: 7000 }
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

async function resolveDsaStats(): Promise<{ dsa: DsaStats; source: string }> {
  const codolio = await fetchCodolio();
  if (codolio) {
    lkgDsa = { value: codolio, at: Date.now() };
    return { dsa: codolio, source: "codolio" };
  }

  const codeyes = await fetchCodEyes();
  if (codeyes) {
    lkgDsa = { value: codeyes, at: Date.now() };
    return { dsa: codeyes, source: "codeyes" };
  }

  const lcDirect = await fetchLeetCodeDirect();
  if (lcDirect) {
    lkgDsa = { value: lcDirect, at: Date.now() };
    return { dsa: lcDirect, source: "leetcode-direct" };
  }

  if (lkgDsa && Date.now() - lkgDsa.at < LKG_MAX_AGE_MS) {
    return { dsa: lkgDsa.value, source: "lkg-cache" };
  }

  return { dsa: FB.dsa, source: "fallback" };
}

async function resolveGithubStats(): Promise<{ total: number; source: string }> {
  const live = await fetchGitHubContributions();
  if (live) {
    lkgGithub = { value: live.total, at: Date.now() };
    return live;
  }

  if (lkgGithub && Date.now() - lkgGithub.at < LKG_MAX_AGE_MS) {
    return { total: lkgGithub.value, source: "lkg-cache" };
  }

  return { total: FB.github.totalContributions, source: "fallback" };
}

/* ── Route handler ────────────────────────────────────────────────── */
export async function GET() {
  const [dsaRes, ghRes] = await Promise.allSettled([
    resolveDsaStats(),
    resolveGithubStats(),
  ]);

  const dsaResolved =
    dsaRes.status === "fulfilled"
      ? dsaRes.value
      : { dsa: FB.dsa, source: "fallback" };
  const ghResolved =
    ghRes.status === "fulfilled"
      ? ghRes.value
      : { total: FB.github.totalContributions, source: "fallback" };

  return NextResponse.json(
    {
      dsa: dsaResolved.dsa,
      github: { totalContributions: ghResolved.total, profileUrl: FB.github.profileUrl },
      // Legacy field for backward compat with any old code reading `.leetcode`
      leetcode: dsaResolved.dsa.totalSolved,
      sources: { dsa: dsaResolved.source, github: ghResolved.source },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    }
  );
}
