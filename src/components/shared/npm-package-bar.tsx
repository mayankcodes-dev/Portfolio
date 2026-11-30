"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Package } from "lucide-react";

interface NpmStatsData {
  version: string;
  downloadsMonthly: number | null;
}

const packageCache = new Map<string, Promise<NpmStatsData | null>>();

function fetchNpmStats(pkg: string): Promise<NpmStatsData | null> {
  if (!packageCache.has(pkg)) {
    const req = fetch(`/api/npm-stats?pkg=${encodeURIComponent(pkg)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { version?: string; downloadsMonthly?: number | null } | null) =>
        d?.version
          ? {
              version: d.version,
              downloadsMonthly: typeof d.downloadsMonthly === "number" ? d.downloadsMonthly : null,
            }
          : null
      )
      .catch(() => null);
    packageCache.set(pkg, req);
  }
  return packageCache.get(pkg)!;
}

interface NpmBadgeProps {
  packageName: string;
  fallbackVersion?: string;
}

export function NpmPackageBadge({ packageName, fallbackVersion = "1.0.0" }: NpmBadgeProps) {
  const [stats, setStats] = useState<NpmStatsData>({
    version: fallbackVersion,
    downloadsMonthly: null,
  });

  useEffect(() => {
    let cancelled = false;
    fetchNpmStats(packageName).then((data) => {
      if (!cancelled && data) setStats(data);
    });
    return () => {
      cancelled = true;
    };
  }, [packageName]);

  const dlText =
    stats.downloadsMonthly !== null && stats.downloadsMonthly > 0
      ? ` · ${stats.downloadsMonthly.toLocaleString()}/mo`
      : "";

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-red-700">
      <Package className="size-3" />
      npm v{stats.version}
      {dlText}
    </span>
  );
}

interface NpmInstallButtonProps {
  command: string;
  compact?: boolean;
}

export function NpmInstallCommand({ command, compact = false }: NpmInstallButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await navigator.clipboard?.writeText(command);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy command: ${command}`}
      title="Copy install command"
      className={`inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white/80 hover:border-neutral-400 hover:bg-white text-neutral-700 font-mono transition-colors ${
        compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
      }`}
    >
      <span className="text-neutral-400 select-none">$</span>
      <span className="truncate">{command}</span>
      {copied ? (
        <Check className="size-3 text-emerald-600 flex-shrink-0" />
      ) : (
        <Copy className="size-3 text-neutral-400 flex-shrink-0" />
      )}
    </button>
  );
}
