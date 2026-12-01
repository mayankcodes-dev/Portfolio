import { NextResponse } from "next/server";
import { fetchWithRetry } from "@/lib/fetch-with-retry";

const USERNAME = "mayankcodes-dev";
const REVALIDATE = 3600; // 1 hour

const LC_CALENDAR_QUERY = `query ($username: String!) {
  matchedUser(username: $username) {
    userCalendar { submissionCalendar }
  }
}`;

export async function GET() {
  // Primary: official LeetCode GraphQL (fast, avoids free Render cold starts)
  try {
    const res = await fetchWithRetry(
      "https://leetcode.com/graphql",
      {
        method: "POST",
        next: { revalidate: REVALIDATE },
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "Mozilla/5.0",
        },
        body: JSON.stringify({ query: LC_CALENDAR_QUERY, variables: { username: USERNAME } }),
      },
      { retries: 1, timeoutMs: 7000 }
    );

    if (res.ok) {
      const json = await res.json();
      const submissionCalendar = json?.data?.matchedUser?.userCalendar?.submissionCalendar;
      if (submissionCalendar) {
        return NextResponse.json(
          { submissionCalendar },
          {
            headers: {
              "Cache-Control": `public, s-maxage=${REVALIDATE}, stale-while-revalidate=1800`,
            },
          }
        );
      }
    }
  } catch {
    // Fall through to alfa-leetcode-api mirror
  }

  // Secondary mirror: alfa-leetcode-api
  try {
    const res = await fetchWithRetry(
      `https://alfa-leetcode-api.onrender.com/${USERNAME}/calendar`,
      {
        next: { revalidate: REVALIDATE },
        headers: { Accept: "application/json" },
      },
      { retries: 1, timeoutMs: 12000 }
    );

    if (!res.ok) throw new Error(`LeetCode calendar API ${res.status}`);

    const data = await res.json();

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": `public, s-maxage=${REVALIDATE}, stale-while-revalidate=1800`,
      },
    });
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
