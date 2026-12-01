import { NextResponse } from "next/server";
import { fetchWithRetry } from "@/lib/fetch-with-retry";

const USERNAME = "mayankcodes-dev";
const REVALIDATE = 300; // 5 minutes — keep heatmap synced closely with hero stats

export async function GET() {
  try {
    const res = await fetchWithRetry(
      `https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`,
      {
        next: { revalidate: REVALIDATE },
        headers: { Accept: "application/json" },
      },
      { retries: 2, timeoutMs: 8000 }
    );

    if (!res.ok) throw new Error(`GitHub calendar API ${res.status}`);

    const data = await res.json();
    const contributions: { date: string; count: number; level: number }[] =
      data?.contributions ?? [];

    if (contributions.length === 0) throw new Error("empty contributions");

    return NextResponse.json(
      { contributions, total: data?.total ?? {} },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${REVALIDATE}, stale-while-revalidate=600`,
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "unavailable" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
