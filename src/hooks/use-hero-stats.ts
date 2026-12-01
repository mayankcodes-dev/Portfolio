"use client";

import { useState, useEffect } from "react";
import { STATS_FALLBACK } from "@/data/profile";

interface HeroStats {
  problemsRaw: number;
  contributionsRaw: number;
  problems: string;
  contributions: string;
  problemsIsFallback: boolean;
  contributionsIsFallback: boolean;
  loading: boolean;
}

const FALLBACK_PROBLEMS = STATS_FALLBACK.dsaTotalSolved;
const FALLBACK_CONTRIBUTIONS = STATS_FALLBACK.githubTotalContributions;
const LKG_STORAGE_KEY = "hero_stats_lkg_v2";
const LKG_TTL_MS = 12 * 60 * 60 * 1000;

interface CachedHeroStats {
  problems?: number;
  contributions?: number;
  at: number;
}

function fmt(n: number, isFallback = false): string {
  if (isFallback) return `${n}+`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(".0", "")}K`;
  return `${n}`;
}

function readLkg(): CachedHeroStats | null {
  try {
    const raw = localStorage.getItem(LKG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedHeroStats;
    if (!parsed?.at || Date.now() - parsed.at > LKG_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLkg(problems?: number | null, contributions?: number | null) {
  try {
    if (!problems && !contributions) return;
    const existing = readLkg();
    const next: CachedHeroStats = {
      problems: typeof problems === "number" ? problems : existing?.problems,
      contributions: typeof contributions === "number" ? contributions : existing?.contributions,
      at: Date.now(),
    };
    localStorage.setItem(LKG_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

export function useHeroStats(): HeroStats {
  const [problems, setProblems] = useState<number | null>(null);
  const [contributions, setContributions] = useState<number | null>(null);
  const [problemsFallback, setProblemsFallback] = useState(false);
  const [contributionsFallback, setContributionsFallback] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadWithRetry() {
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
          const res = await fetch("/api/stats", {
            cache: "no-store",
            signal: controller.signal,
          });
          clearTimeout(timeout);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);

          const data: {
            dsa?: { totalSolved?: number };
            github?: { totalContributions?: number };
            leetcode?: number;
            sources?: { dsa?: string; github?: string };
          } = await res.json();

          if (cancelled) return;

          const p = data?.dsa?.totalSolved ?? data?.leetcode ?? null;
          const c = data?.github?.totalContributions ?? null;
          const pFromFallback = data?.sources?.dsa === "fallback";
          const cFromFallback = data?.sources?.github === "fallback";

          const lkg = readLkg();

          if (typeof p === "number" && !pFromFallback) {
            setProblems(p);
            setProblemsFallback(false);
          } else if (lkg?.problems) {
            setProblems(lkg.problems);
            setProblemsFallback(false);
          } else {
            setProblems(null);
            setProblemsFallback(true);
          }

          if (typeof c === "number" && !cFromFallback) {
            setContributions(c);
            setContributionsFallback(false);
          } else if (lkg?.contributions) {
            setContributions(lkg.contributions);
            setContributionsFallback(false);
          } else {
            setContributions(null);
            setContributionsFallback(true);
          }

          writeLkg(
            typeof p === "number" && !pFromFallback ? p : null,
            typeof c === "number" && !cFromFallback ? c : null
          );

          setLoading(false);
          return;
        } catch {
          clearTimeout(timeout);
          if (attempt === 0 && !cancelled) {
            await new Promise((r) => setTimeout(r, 450));
          }
        }
      }

      // All attempts failed -> use client LKG if fresh, otherwise 1000+ / 2500+ fallbacks
      if (!cancelled) {
        const lkg = readLkg();
        if (lkg?.problems) {
          setProblems(lkg.problems);
          setProblemsFallback(false);
        } else {
          setProblems(null);
          setProblemsFallback(true);
        }
        if (lkg?.contributions) {
          setContributions(lkg.contributions);
          setContributionsFallback(false);
        } else {
          setContributions(null);
          setContributionsFallback(true);
        }
        setLoading(false);
      }
    }

    loadWithRetry();

    return () => {
      cancelled = true;
    };
  }, []);

  const p = problems ?? FALLBACK_PROBLEMS;
  const c = contributions ?? FALLBACK_CONTRIBUTIONS;
  const isPFallback = problems === null && problemsFallback;
  const isCFallback = contributions === null && contributionsFallback;

  return {
    problemsRaw: p,
    contributionsRaw: c,
    problems: fmt(p, isPFallback),
    contributions: fmt(c, isCFallback),
    problemsIsFallback: isPFallback,
    contributionsIsFallback: isCFallback,
    loading,
  };
}
