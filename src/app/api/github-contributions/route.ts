import { NextResponse } from "next/server";
import { STATS_FALLBACK } from "@/data/profile";
import { fetchAllTimeGitHubContributions } from "@/lib/github-stats";

export const dynamic = "force-dynamic";

const USERNAME = "mayankcodes-dev";

export async function GET() {
  const live = await fetchAllTimeGitHubContributions(USERNAME);
  if (live) {
    return NextResponse.json({
      contributions: live.total,
      source: live.source,
    });
  }

  return NextResponse.json({
    contributions: STATS_FALLBACK.githubTotalContributions,
    source: "static",
  });
}
