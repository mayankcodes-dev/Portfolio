"use client";

import { useState, useEffect } from "react";
import { STATS_FALLBACK } from "@/data/profile";

interface HeroStats {
  problemsRaw: number;
  contributionsRaw: number;
  problems: string;
  contributions: string;
  loading: boolean;
}

const FALLBACK_PROBLEMS      = STATS_FALLBACK.dsaTotalSolved;
const FALLBACK_CONTRIBUTIONS = STATS_FALLBACK.githubTotalContributions;

function fmt(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(".0", "")}K`;
  return `${n}`;
}

export function useHeroStats(): HeroStats {
  const [problems,      setProblems]      = useState<number | null>(null);
  const [contributions, setContributions] = useState<number | null>(null);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    // Single fetch — /api/stats returns both dsa + github in one request
    fetch("/api/stats", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {
        dsa?: { totalSolved?: number };
        github?: { totalContributions?: number };
        leetcode?: number;
      } | null) => {
        if (cancelled) return;
        if (data) {
          const p = data?.dsa?.totalSolved ?? data?.leetcode ?? null;
          const c = data?.github?.totalContributions ?? null;
          setProblems(typeof p === "number" ? p : null);
          setContributions(typeof c === "number" ? c : null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const p = problems      ?? FALLBACK_PROBLEMS;
  const c = contributions ?? FALLBACK_CONTRIBUTIONS;

  return {
    problemsRaw:      p,
    contributionsRaw: c,
    problems:         fmt(p),
    contributions:    fmt(c),
    loading,
  };
}
