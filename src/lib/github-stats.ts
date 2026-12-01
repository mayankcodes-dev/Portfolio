/**
 * Shared all-time GitHub contributions fetcher used by `/api/stats` and
 * `/api/github-contributions`. Aggregates contributions across every active year
 * from account creation through the current year rather than only the last 365 days.
 */

import { fetchWithRetry } from "@/lib/fetch-with-retry";

const DEFAULT_START_YEAR = 2024; // mayankcodes-dev joined 2024-10-05
const REVALIDATE_SECONDS = 300;

function parseCount(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseInt(raw.replace(/,/g, ""), 10);
  return Number.isFinite(n) ? n : null;
}

function yearRange(startYear: number, endYear: number): number[] {
  const years: number[] = [];
  for (let y = startYear; y <= endYear; y++) years.push(y);
  return years;
}

async function resolveJoinYear(username: string): Promise<number> {
  try {
    const res = await fetchWithRetry(
      `https://api.github.com/users/${encodeURIComponent(username)}`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "application/vnd.github+json",
        },
        next: { revalidate: 86400 },
      },
      { retries: 0, timeoutMs: 3000 }
    );
    if (!res.ok) return DEFAULT_START_YEAR;
    const json = (await res.json()) as { created_at?: string };
    const parsedYear = json?.created_at
      ? new Date(json.created_at).getUTCFullYear()
      : NaN;
    const currentYear = new Date().getUTCFullYear();
    return Number.isFinite(parsedYear) && parsedYear >= 2008 && parsedYear <= currentYear
      ? parsedYear
      : DEFAULT_START_YEAR;
  } catch {
    return DEFAULT_START_YEAR;
  }
}

async function fetchViaGraphQL(
  username: string,
  token: string
): Promise<{ total: number; source: string } | null> {
  try {
    const yearsRes = await fetchWithRetry(
      "https://api.github.com/graphql",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `query ($login: String!) {
            user(login: $login) {
              contributionsCollection {
                contributionYears
              }
            }
          }`,
          variables: { login: username },
        }),
        next: { revalidate: REVALIDATE_SECONDS },
      },
      { retries: 1, timeoutMs: 7000 }
    );
    if (!yearsRes.ok) return null;

    const yearsJson = (await yearsRes.json()) as {
      data?: { user?: { contributionsCollection?: { contributionYears?: number[] } } };
    };
    const rawYears = yearsJson?.data?.user?.contributionsCollection?.contributionYears;
    const currentYear = new Date().getUTCFullYear();
    const years =
      Array.isArray(rawYears) && rawYears.length > 0
        ? Array.from(new Set(rawYears.filter((y) => Number.isInteger(y) && y >= 2008 && y <= currentYear + 1))).sort()
        : yearRange(DEFAULT_START_YEAR, currentYear);

    const aliases = years
      .map(
        (y) =>
          `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`
      )
      .join("\n");

    const sumRes = await fetchWithRetry(
      "https://api.github.com/graphql",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `query ($login: String!) { user(login: $login) { ${aliases} } }`,
          variables: { login: username },
        }),
        next: { revalidate: REVALIDATE_SECONDS },
      },
      { retries: 1, timeoutMs: 7000 }
    );
    if (!sumRes.ok) return null;

    const sumJson = (await sumRes.json()) as {
      data?: { user?: Record<string, { contributionCalendar?: { totalContributions?: number } }> };
    };
    const userNode = sumJson?.data?.user;
    if (!userNode) return null;

    let total = 0;
    for (const y of years) {
      const count = userNode[`y${y}`]?.contributionCalendar?.totalContributions;
      if (typeof count !== "number") return null;
      total += count;
    }

    return total > 0 ? { total, source: "github-graphql" } : null;
  } catch {
    return null;
  }
}

async function fetchViaGitHubHtml(
  username: string
): Promise<{ total: number; source: string } | null> {
  try {
    const startYear = await resolveJoinYear(username);
    const currentYear = new Date().getUTCFullYear();
    const years = yearRange(startYear, currentYear);

    const yearCounts = await Promise.all(
      years.map(async (y) => {
        const res = await fetchWithRetry(
          `https://github.com/users/${encodeURIComponent(username)}/contributions?from=${y}-01-01&to=${y}-12-31`,
          {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
                "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
              Accept: "text/html,application/xhtml+xml",
              "Accept-Language": "en-US,en;q=0.9",
            },
            next: { revalidate: REVALIDATE_SECONDS },
          },
          { retries: 1, timeoutMs: 7000 }
        );
        if (!res.ok) return null;
        const html = await res.text();
        const match = html.match(/([\d,]+)\s+contributions?\s+in\s+(?:the\s+last\s+year|\d{4})/i);
        return parseCount(match?.[1]);
      })
    );

    if (yearCounts.some((c) => c === null)) return null;
    const total = yearCounts.reduce<number>((sum, c) => sum + (c ?? 0), 0);
    return total > 0 ? { total, source: "github-html" } : null;
  } catch {
    return null;
  }
}

async function fetchViaJogruberAllYears(
  username: string
): Promise<{ total: number; source: string } | null> {
  try {
    const res = await fetchWithRetry(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}`,
      { next: { revalidate: REVALIDATE_SECONDS } },
      { retries: 2, timeoutMs: 7000 }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as {
      total?: number | Record<string, number>;
      contributions?: { date: string; count: number }[];
    };

    if (data?.total && typeof data.total === "object") {
      const yearSum = Object.entries(data.total)
        .filter(([k, v]) => /^\d{4}$/.test(k) && typeof v === "number")
        .reduce((sum, [, v]) => sum + v, 0);
      if (yearSum > 0) return { total: yearSum, source: "jogruber" };
    }

    if (Array.isArray(data?.contributions) && data.contributions.length > 0) {
      const allSum = data.contributions.reduce(
        (sum, entry) => sum + (typeof entry?.count === "number" ? entry.count : 0),
        0
      );
      if (allSum > 0) return { total: allSum, source: "jogruber" };
    }

    if (typeof data?.total === "number" && data.total > 0) {
      return { total: data.total, source: "jogruber" };
    }

    return null;
  } catch {
    return null;
  }
}

export async function fetchAllTimeGitHubContributions(
  username: string
): Promise<{ total: number; source: string } | null> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    const gql = await fetchViaGraphQL(username, token);
    if (gql) return gql;
  }

  const htmlTotal = await fetchViaGitHubHtml(username);
  if (htmlTotal) return htmlTotal;

  return fetchViaJogruberAllYears(username);
}
