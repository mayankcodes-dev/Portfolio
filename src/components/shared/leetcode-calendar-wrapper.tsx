"use client";

import { useEffect, useState } from "react";
import { type Activity } from "react-activity-calendar";
import ActivityHeatmapCard from "./activity-heatmap-card";

const LEETCODE_THEME = {
  light: ["#ebebeb", "#fde8c8", "#f9b870", "#e07b20", "#b35a00"],
  dark:  ["#161b22", "#5a2d00", "#994500", "#d46a00", "#ff9900"],
};

export default function LeetCodeCalendarWrapper() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [total,      setTotal]      = useState<number | null>(null);
  const [error,      setError]      = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/leetcode-calendar")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((json) => {
        if (cancelled) return;

        // API returns { submissionCalendar: "{\"timestamp\": count, ...}" }
        const raw: Record<string, number> =
          typeof json.submissionCalendar === "string"
            ? JSON.parse(json.submissionCalendar)
            : json.submissionCalendar ?? {};

        if (Object.keys(raw).length === 0) {
          setError(true);
          return;
        }

        const now        = new Date();
        const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        const startStr   = oneYearAgo.toISOString().split("T")[0];
        const endStr     = now.toISOString().split("T")[0];

        // Deduplicate & aggregate timestamps that fall on the same UTC date
        const dailyTotals = new Map<string, number>();
        for (const [ts, count] of Object.entries(raw)) {
          const secs = Number(ts);
          if (!Number.isFinite(secs)) continue;
          const dateStr = new Date(secs * 1000).toISOString().split("T")[0];
          if (dateStr >= startStr && dateStr <= endStr) {
            dailyTotals.set(dateStr, (dailyTotals.get(dateStr) ?? 0) + (Number(count) || 0));
          }
        }

        const activities: Activity[] = Array.from(dailyTotals.entries())
          .map(([dateStr, count]) => {
            const level: 0 | 1 | 2 | 3 | 4 =
              count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 8 ? 3 : 4;
            return { date: dateStr, count, level } satisfies Activity;
          })
          .sort((a, b) => a.date.localeCompare(b.date));

        if (activities.length === 0) {
          setError(true);
          return;
        }

        // Pad start/end anchors
        if (activities[0].date > startStr) {
          activities.unshift({ date: startStr, count: 0, level: 0 });
        }
        if (activities[activities.length - 1].date < endStr) {
          activities.push({ date: endStr, count: 0, level: 0 });
        }

        const yearTotal = activities.reduce((s, a) => s + a.count, 0);
        setTotal(yearTotal);
        setActivities(activities);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => { cancelled = true; };
  }, []);

  return (
    <ActivityHeatmapCard
      activities={activities}
      totalCount={total}
      label="LeetCode Submissions"
      countLabel="{n} submissions in the last year"
      theme={LEETCODE_THEME}
      error={error}
    />
  );
}
