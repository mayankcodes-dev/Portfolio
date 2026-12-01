"use client";

import { useState, useEffect, useRef } from "react";
import { Code2 } from "lucide-react";
import {
  buildMicrolinkScreenshotUrl,
  isDarkBadgeMedia,
  isStaticLogoProject,
  isTransparentLogoMedia,
} from "@/lib/project-media";

/* ── Colour palette per tech ─────────────────────────────────────────────── */
const TECH_COLOURS: Record<string, string> = {
  "Next.js":      "#000000",
  "React":        "#61dafb",
  "Vite":         "#646cff",
  "TypeScript":   "#3178c6",
  "JavaScript":   "#f7df1e",
  "Node.js":      "#3c873a",
  "Express":      "#404040",
  "MongoDB":      "#47a248",
  "Tailwind CSS": "#38bdf8",
  "Tailwind":     "#38bdf8",
  "HTML5":        "#e34f26",
  "HTML":         "#e34f26",
  "CSS3":         "#264de4",
  "CSS":          "#264de4",
  "Bootstrap":    "#7952b3",
  "Docker":       "#0db7ed",
  "Firebase":     "#ffca28",
  "Stripe":       "#635bff",
  "Clerk":        "#6c47ff",
  "Cloudinary":   "#3448c5",
  "Razorpay":     "#072654",
};

function getTechColour(tech: string): string {
  return TECH_COLOURS[tech] ?? "#6b7280";
}

/* ── Gradient placeholder when everything fails ──────────────────────────── */
function TechPlaceholder({ title, technologies }: { title: string; technologies: string[] }) {
  const topTechs = technologies.slice(0, 3);
  const colours  = topTechs.map(getTechColour);
  const gradient =
    colours.length >= 2
      ? `linear-gradient(135deg, ${colours[0]}22 0%, ${colours[1]}22 50%, ${colours[2] ?? colours[0]}22 100%)`
      : `linear-gradient(135deg, #f4f4f5 0%, #e4e4e7 100%)`;

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-3 select-none"
      style={{ background: gradient }}
    >
      <Code2 className="size-8 text-neutral-300" />
      <span className="text-[11px] font-medium text-neutral-400 max-w-[80%] text-center line-clamp-1">
        {title}
      </span>
      <div className="flex flex-wrap justify-center gap-1.5 max-w-[160px]">
        {topTechs.map((t) => (
          <span
            key={t}
            className="text-[9px] font-mono px-1.5 py-0.5 rounded border"
            style={{
              color:            getTechColour(t),
              borderColor:      `${getTechColour(t)}44`,
              backgroundColor:  `${getTechColour(t)}11`,
            }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Main component ───────────────────────────────────────────────────────── */
interface ProjectCoverProps {
  /** Project ID used to distinguish bundled logo exceptions */
  projectId?:   string;
  /** Static preview/logo path (public/images/…) used directly for logo exceptions or as live fallback */
  image:        string;
  /** Live URL to screenshot via microlink */
  link?:        string;
  title:        string;
  technologies: string[];
  /** Extra className for the outer wrapper */
  className?:   string;
}

type Stage = "skeleton" | "loading" | "loaded" | "preview-loading" | "preview-loaded" | "placeholder";

export default function ProjectCover({
  projectId,
  image,
  link,
  title,
  technologies,
  className = "",
}: ProjectCoverProps) {
  const staticOnly = isStaticLogoProject(projectId);
  const initialStage: Stage = staticOnly
    ? image
      ? "preview-loading"
      : "placeholder"
    : link
    ? "skeleton"
    : image
    ? "preview-loading"
    : "placeholder";

  const [stage,   setStage]   = useState<Stage>(initialStage);
  const [attempt, setAttempt] = useState(0);
  const retryTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMounted    = useRef(true);
  const liveImgRef   = useRef<HTMLImageElement>(null);
  const staticImgRef = useRef<HTMLImageElement>(null);

  const fallbackStage: Stage = image ? "preview-loading" : "placeholder";

  /* Handle cached / pre-hydration images & reset on source changes */
  useEffect(() => {
    setAttempt(0);
    if (retryTimer.current) {
      clearTimeout(retryTimer.current);
      retryTimer.current = null;
    }
    if (staticOnly) {
      if (!image) {
        setStage("placeholder");
        return;
      }
      const el = staticImgRef.current;
      setStage(el && el.complete && el.naturalWidth > 0 ? "preview-loaded" : "preview-loading");
    } else if (link) {
      setStage("skeleton");
    } else if (image) {
      const el = staticImgRef.current;
      setStage(el && el.complete && el.naturalWidth > 0 ? "preview-loaded" : "preview-loading");
    } else {
      setStage("placeholder");
    }
  }, [projectId, image, link, staticOnly]);

  /* Stagger live Microlink requests slightly so /projects grid avoids rate-limit bursts */
  useEffect(() => {
    isMounted.current = true;
    if (!staticOnly && link) {
      const t = setTimeout(() => {
        if (isMounted.current) setStage("loading");
      }, 600);
      return () => {
        clearTimeout(t);
        isMounted.current = false;
      };
    }
    return () => {
      isMounted.current = false;
    };
  }, [staticOnly, link]);

  /* Safety timeout if Microlink hangs on an unreachable deployment */
  useEffect(() => {
    if (stage !== "loading") return;
    const t = setTimeout(() => {
      if (isMounted.current) setStage(fallbackStage);
    }, 18000);
    return () => clearTimeout(t);
  }, [stage, fallbackStage]);

  /* Detect cached live or preview images on stage transition */
  useEffect(() => {
    if (stage === "loading") {
      const el = liveImgRef.current;
      if (el && el.complete && el.naturalWidth > 0) setStage("loaded");
    } else if (stage === "preview-loading") {
      const el = staticImgRef.current;
      if (el && el.complete && el.naturalWidth > 0) setStage("preview-loaded");
    }
  }, [stage]);

  /* Cleanup any lingering retry timers */
  useEffect(() => {
    return () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, []);

  function handleLiveError() {
    if (!isMounted.current) return;
    const maxRetries = image ? 1 : 2;
    if (attempt < maxRetries) {
      const nextAttempt = attempt + 1;
      const delay = image ? 1800 : [3000, 8000][attempt] ?? 8000;
      retryTimer.current = setTimeout(() => {
        if (isMounted.current) {
          setAttempt(nextAttempt);
          setStage("loading");
        }
      }, delay);
      setStage("skeleton");
    } else {
      setStage(fallbackStage);
    }
  }

  const isPreviewStage = stage === "preview-loading" || stage === "preview-loaded";
  const isTransparentLogo = isPreviewStage && isTransparentLogoMedia(projectId, image);
  const isDarkBadge = isPreviewStage && isDarkBadgeMedia(projectId, image);

  /* ── Static logo or preview fallback stage ── */
  if (isPreviewStage && image) {
    return (
      <div
        className={`relative h-44 overflow-hidden ${
          isTransparentLogo
            ? "bg-transparent"
            : isDarkBadge
            ? "bg-black border-b border-neutral-800"
            : "bg-neutral-50 border-b border-neutral-100"
        } ${className}`}
      >
        {stage !== "preview-loaded" && !isTransparentLogo && (
          <div className="absolute inset-0 bg-neutral-100 overflow-hidden">
            <div className="shimmer absolute inset-0" />
          </div>
        )}
        <img
          ref={staticImgRef}
          src={image}
          alt={title}
          className={`h-full w-full transition-opacity duration-300 ${
            isTransparentLogo
              ? "object-contain p-6"
              : isDarkBadge
              ? "object-contain p-2.5"
              : "object-cover object-top"
          } ${stage === "preview-loaded" || isTransparentLogo ? "opacity-100" : "opacity-0"}`}
          onLoad={() => { if (isMounted.current) setStage("preview-loaded"); }}
          onError={() => { if (isMounted.current) setStage("placeholder"); }}
        />
      </div>
    );
  }

  /* ── Live website screenshot stage (with fallback to bundled preview or placeholder) ── */
  return (
    <div className={`relative h-44 overflow-hidden bg-neutral-50 border-b border-neutral-100 ${className}`}>
      {(stage === "skeleton" || stage === "loading") && (
        <div className="absolute inset-0 bg-neutral-100 overflow-hidden">
          <div className="shimmer absolute inset-0" />
          <span className="absolute bottom-2 right-2.5 text-[9px] font-mono text-neutral-300 select-none">
            loading preview…
          </span>
        </div>
      )}

      {(stage === "loading" || stage === "loaded") && link && (
        <img
          ref={liveImgRef}
          key={attempt}
          src={buildMicrolinkScreenshotUrl(link, attempt, 10000)}
          alt={title}
          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${
            stage === "loaded" ? "opacity-100" : "opacity-0"
          }`}
          loading="lazy"
          onLoad={() => {
            if (isMounted.current) setStage("loaded");
          }}
          onError={handleLiveError}
        />
      )}

      {stage === "placeholder" && (
        <TechPlaceholder title={title} technologies={technologies} />
      )}
    </div>
  );
}
