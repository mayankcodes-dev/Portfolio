"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Code2 } from "lucide-react";
import { projects } from "@/data/projects";
import { NpmPackageBadge, NpmInstallCommand } from "@/components/shared/npm-package-bar";
import {
  buildLiveScreenshotUrl,
  buildMicrolinkScreenshotUrl,
  getInitialMediaStage,
  isDarkBadgeMedia,
  isTransparentLogoMedia,
  type ProjectMediaStage,
} from "@/lib/project-media";

/* ── Pinned projects in explicit order ──────────────────────────────────── */
const PINNED_ORDER = [
  "yoyo",
  "cliniq",
  "rakshak",
  "flight-shield",
  "spotsync",
  "note-keeper",
  "mayank-developer",
  "reducate-university",
];
const pinnedProjects = projects
  .filter((p) => p.isPinned)
  .sort((a, b) => {
    const ai = PINNED_ORDER.indexOf(a.id);
    const bi = PINNED_ORDER.indexOf(b.id);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

/* ── Tech colour map ──────────────────────────────────────────────────────── */
const TECH_COLOURS: Record<string, string> = {
  "React":        "#61dafb",
  "Next.js":      "#000000",
  "Vite":         "#646cff",
  "TypeScript":   "#3178c6",
  "Node.js":      "#3c873a",
  "Express":      "#404040",
  "MongoDB":      "#47a248",
  "Tailwind CSS": "#38bdf8",
  "Tailwind":     "#38bdf8",
  "JavaScript":   "#f7df1e",
  "Stripe":       "#635bff",
  "Clerk":        "#6c47ff",
  "Cloudinary":   "#3448c5",
  "Passport.js":  "#34d058",
  "Mongoose":     "#880000",
  "MapTiler":     "#3d9970",
};

function getTechColor(t: string) {
  return TECH_COLOURS[t] ?? "#6b7280";
}

/* ── GitHub icon ──────────────────────────────────────────────────────────── */
const GhIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden>
    <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03A9.56 9.56 0 0 1 12 6.84a9.56 9.56 0 0 1 2.5.34c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z" />
  </svg>
);

/* ── Project image: bundled preview image first, live website screenshot when absent ── */
function ProjectImage({
  projectId, image, link, title, technologies,
}: {
  projectId: string; image: string; link?: string; title: string; technologies: string[];
}) {
  const [stage, setStage] = useState<ProjectMediaStage>(() =>
    getInitialMediaStage({ projectId, image, link }),
  );
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setAttempt(0);
    setStage(getInitialMediaStage({ projectId, image, link }));
    setLoaded(false);
  }, [projectId, image, link]);

  const liveUrl = link
    ? attempt === 0
      ? buildLiveScreenshotUrl(link, 7)
      : buildMicrolinkScreenshotUrl(link, 0, 8000)
    : "";

  const topTechs = technologies.slice(0, 3);

  /* Gradient placeholder */
  const colours = topTechs.map(getTechColor);
  const gradient =
    colours.length >= 2
      ? `linear-gradient(135deg, ${colours[0]}22 0%, ${colours[1]}22 55%, ${colours[2] ?? colours[0]}22 100%)`
      : "linear-gradient(135deg, #f4f4f5 0%, #e4e4e7 100%)";

  const src =
    stage === "live" ? liveUrl : stage === "preview" ? image : "";
  const isTransparentLogo = isTransparentLogoMedia(projectId, src);
  const isDarkBadge = isDarkBadgeMedia(projectId, src);

  /* Handle cached / pre-hydration completed images whose onLoad already fired */
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src, stage]);

  /* Safety timeout when live capture stalls on a sleeping/unreachable site */
  useEffect(() => {
    if (stage !== "live" || loaded) return;
    const t = setTimeout(() => {
      setLoaded(false);
      setStage(image ? "preview" : "placeholder");
    }, 24000);
    return () => clearTimeout(t);
  }, [stage, loaded, image]);

  function handleImgError() {
    if (stage === "live") {
      if (attempt === 0 && link) {
        setLoaded(false);
        setAttempt(1);
        return;
      }
      setLoaded(false);
      setStage(image ? "preview" : "placeholder");
    } else if (stage === "preview") {
      setLoaded(false);
      setStage("placeholder");
    }
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden rounded-xl ${
        isTransparentLogo
          ? "bg-transparent"
          : isDarkBadge
          ? "bg-black border border-neutral-800 shadow-[0_10px_28px_-8px_rgba(10,10,10,0.2)]"
          : "bg-[#FAF9F6] border border-neutral-200/90 shadow-[0_10px_28px_-8px_rgba(10,10,10,0.12)]"
      }`}
    >
      {/* Shimmer while loading (omitted on transparent vector logos) */}
      {!loaded && stage !== "placeholder" && !isTransparentLogo && (
        <div className="absolute inset-0 bg-neutral-100 overflow-hidden">
          <div className="shimmer absolute inset-0" />
        </div>
      )}

      {/* Image — live screenshot or bundled preview/logo fallback */}
      {stage !== "placeholder" && src && (
        <img
          key={`${stage}-${src}`}
          ref={imgRef}
          src={src}
          alt={title}
          className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
            isTransparentLogo
              ? "object-contain p-6"
              : isDarkBadge
              ? "object-contain p-2.5"
              : "object-cover object-top"
          } ${loaded || isTransparentLogo ? "opacity-100" : "opacity-0"}`}
          loading="eager"
          onLoad={() => setLoaded(true)}
          onError={handleImgError}
        />
      )}

      {/* Tech-stack gradient fallback */}
      {stage === "placeholder" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ background: gradient }}>
          <Code2 className="size-10 text-neutral-300" />
          <div className="flex flex-wrap justify-center gap-1.5 max-w-[200px]">
            {topTechs.map((t) => (
              <span
                key={t}
                className="text-[10px] font-mono px-2 py-0.5 rounded border"
                style={{
                  color: getTechColor(t),
                  borderColor: `${getTechColor(t)}44`,
                  backgroundColor: `${getTechColor(t)}11`,
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main section ─────────────────────────────────────────────────────────── */
export default function ProjectsSection() {
  return (
    <section id="projects" className="relative border-t border-neutral-200/70 bg-[#F5F3F0]">
      <div className="absolute inset-0 bg-grid opacity-[0.18] pointer-events-none" aria-hidden />

      <div className="relative mx-auto max-w-5xl px-6 md:px-8 pt-20 md:pt-28 z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 md:mb-14 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <p className="eyebrow mb-2">Featured Projects</p>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              What I&apos;ve built
            </h2>
          </div>

        </motion.div>

      </div>

      {/* Sticky stacking project rows on mobile & desktop — opaque section bg + top depth shadow */}
      <div className="relative">
        {pinnedProjects.map((project, i) => (
          <div
            key={project.id}
            className={`sticky bg-[#F5F3F0] ${
              i > 0
                ? "border-t border-neutral-200/80 shadow-[0_-12px_28px_-14px_rgba(10,10,10,0.14)]"
                : ""
            }`}
            style={{
              top: `calc(74px + ${i * 5}px)`,
              zIndex: i + 1,
            }}
          >
            <div className="absolute inset-0 bg-grid opacity-[0.18] pointer-events-none" aria-hidden />
            <motion.article
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 mx-auto max-w-5xl px-5 sm:px-6 md:px-8 pb-8 pt-6 md:pb-20 md:pt-12 flex flex-col md:flex-row gap-4 md:gap-12"
            >

              {/* ── Image panel ── */}
              <div className="w-full md:w-[45%] flex-shrink-0 aspect-[16/9] md:aspect-[16/10]">
                <ProjectImage
                  projectId={project.id}
                  image={project.image}
                  link={project.link}
                  title={project.title}
                  technologies={project.technologies}
                />
              </div>

              {/* ── Content panel ── */}
              <div className="flex flex-col justify-center gap-2.5 md:gap-4 flex-1 min-w-0">
                {/* Title + npm package badge */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xl sm:text-2xl md:text-[1.65rem] font-bold tracking-tight text-[#0a0a0a] leading-tight">
                    {project.title}
                  </h3>
                  {project.packageName && (
                    <NpmPackageBadge
                      packageName={project.packageName}
                      fallbackVersion={project.packageVersion}
                    />
                  )}
                </div>

                {/* Description */}
                <p className="text-[13.5px] sm:text-[15px] leading-relaxed text-neutral-600 line-clamp-3 sm:line-clamp-none">
                  {project.longDescription ?? project.description}
                </p>

                {/* Tech stack */}
                <div className="flex flex-wrap gap-1.5">
                  {project.technologies.map((t) => (
                    <span
                      key={t}
                      className="text-[10.5px] sm:text-[11px] font-mono text-neutral-600 bg-[#FAF9F6] border border-neutral-200/90 rounded-md px-2 py-0.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Actions (1 primary CTA + secondary link to avoid button clutter) */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {project.link && (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm gap-1.5"
                    >
                      <ExternalLink className="size-3.5" />
                      {project.packageName ? "npm" : "Live"}
                    </a>
                  )}
                  {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        project.link
                          ? "inline-flex items-center gap-1.5 text-xs font-mono text-neutral-600 hover:text-[#0a0a0a] hover:underline underline-offset-4 transition-colors"
                          : "btn btn-primary btn-sm gap-1.5"
                      }
                    >
                      <GhIcon />
                      Github
                    </a>
                  )}
                  {project.installCommand && (
                    <NpmInstallCommand command={project.installCommand} compact />
                  )}
                </div>
              </div>
            </motion.article>
          </div>
        ))}
      </div>

      {/* Bottom spacer so footer isn't flush */}
      <div className="h-16 md:h-24" />

      {/* Fallback */}
      {pinnedProjects.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Code2 className="mb-4 size-12 text-neutral-200" />
          <p className="text-neutral-500">No pinned projects yet.</p>
        </div>
      )}

    </section>
  );
}
