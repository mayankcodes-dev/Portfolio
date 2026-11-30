import { NextRequest, NextResponse } from "next/server";
import { PORTFOLIO_CONTEXT } from "@/data/portfolio-context";

/* ─── In-memory rate limiter (10 requests per minute per IP) ─── */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 500) {
    for (const [k, v] of rateLimitMap) {
      if (now > v.resetAt) rateLimitMap.delete(k);
    }
  }
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  if (entry.count >= 10) return true;
  entry.count++;
  return false;
}

/* ─── Active Groq production models (ordered by quality → speed) ─── */
const GROQ_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
];

/* ─── POST /api/assistant ─── */
export async function POST(req: NextRequest) {
  /* 1. Rate limit */
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before asking again." },
      { status: 429 }
    );
  }

  /* 2. Parse + validate body */
  let query: string;
  try {
    const body = await req.json();
    query = typeof body.query === "string" ? body.query.trim() : "";
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!query) {
    return NextResponse.json(
      { error: "Query cannot be empty. Try: ask What tech stack does Mayank use?" },
      { status: 400 }
    );
  }

  if (query.length > 500) {
    return NextResponse.json(
      { error: "Query too long. Please keep it under 500 characters." },
      { status: 400 }
    );
  }

  /* 3. Prepare API keys */
  const groqKeys = [
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
  ]
    .map((key) => key?.trim())
    .filter((key): key is string => Boolean(key));

  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (groqKeys.length === 0 && !geminiKey) {
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable. Please contact Mayank directly at admin@mayankcodes.dev" },
      { status: 503 }
    );
  }

  /* 4. Try each Groq (key × model) combination */
  let sawAuthError = false;

  for (const apiKey of groqKeys) {
    for (const model of GROQ_MODELS) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          signal: AbortSignal.timeout(15000),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: PORTFOLIO_CONTEXT },
              { role: "user",   content: query },
            ],
            max_tokens: 220,
            temperature: 0.6,
            stream: false,
          }),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const response: string =
            data?.choices?.[0]?.message?.content?.trim() ?? "No response received.";
          return NextResponse.json({ response });
        }

        const errBody = await groqRes.text().catch(() => "");
        console.warn(`[assistant] model=${model} status=${groqRes.status} body=${errBody.slice(0, 120)}`);

        if (groqRes.status === 401 || groqRes.status === 403) {
          sawAuthError = true;
          break;
        }
      } catch (err) {
        console.error(`[assistant] Network error model=${model}:`, err);
      }
    }
  }

  /* 5. Optional Gemini fallback if GEMINI_API_KEY is configured */
  if (geminiKey) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          signal: AbortSignal.timeout(15000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: PORTFOLIO_CONTEXT }] },
            contents: [{ role: "user", parts: [{ text: query }] }],
            generationConfig: { maxOutputTokens: 220, temperature: 0.6 },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const response: string =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
        if (response) {
          return NextResponse.json({ response });
        }
      } else {
        const errBody = await geminiRes.text().catch(() => "");
        console.warn(`[assistant] gemini status=${geminiRes.status} body=${errBody.slice(0, 120)}`);
      }
    } catch (err) {
      console.error("[assistant] Network error gemini:", err);
    }
  }

  if (sawAuthError) {
    console.error("[assistant] All configured Groq API keys failed authentication (401/403). Update GROQ_API_KEY.");
  }

  return NextResponse.json(
    {
      error: sawAuthError
        ? "Assistant API key needs renewal by the site owner. Meanwhile, try built-in commands (about, skills, projects, contact) or email admin@mayankcodes.dev"
        : "Assistant is unavailable right now. Please try again in a moment or reach out at admin@mayankcodes.dev",
    },
    { status: 503 }
  );
}
