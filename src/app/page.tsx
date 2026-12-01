"use client";

import { useLayoutEffect, useRef, useEffect, useState } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import Image from "next/image";
import gsap from "gsap";
import { ArrowRight, Mail, ExternalLink, Copy, Check, Terminal } from "lucide-react";
import { useHeroStats } from "@/hooks/use-hero-stats";
import Navbar from "@/components/navbar";
import { Footer } from "@/components/sections/footer";
import SkillsSection from "@/components/sections/skills-section";
import ProjectsSection from "@/components/sections/projects-section";
import CliAssistant from "@/components/sections/cli-assistant";
import CertificateCard from "@/components/shared/certificate-card";
import { certificates } from "@/data/certificates";
import dynamic from "next/dynamic";

const GitHubCalendar = dynamic(
  () => import("@/components/shared/github-calendar-wrapper"),
  { ssr: false, loading: () => <div className="rounded-xl border border-neutral-200 bg-[#F5F3F0] shadow-sm h-[172px] animate-pulse mb-6" /> }
);

const LeetCodeCalendar = dynamic(
  () => import("@/components/shared/leetcode-calendar-wrapper"),
  { ssr: false, loading: () => <div className="rounded-xl border border-neutral-200 bg-[#F5F3F0] shadow-sm h-[172px] animate-pulse mb-6" /> }
);

/* ─── Socials ─── */
const SOCIALS = [
  {
    href: "https://github.com/mayankcodes-dev",
    label: "GitHub",
    path: "M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.341-3.369-1.341-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.268 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.026 2.747-1.026.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.933.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.741 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z",
    hoverClass: "hover:text-[#24292e] hover:border-[#24292e]/40",
  },
  {
    href: "https://www.linkedin.com/in/mayankcodes-dev/",
    label: "LinkedIn",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
    hoverClass: "hover:text-[#0A66C2] hover:border-[#0A66C2]/40",
  },
  {
    href: "https://codolio.com/profile/mayankcodes-dev",
    label: "DSA",
    path: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z",
    hoverClass: "hover:text-[#f57c00] hover:border-[#f57c00]/40",
  },
  {
    href: "https://mayankcodes-dev.hashnode.dev/",
    label: "Blog",
    path: "M13.205.043a13.01 13.01 0 0 0-9.23 3.816A13.038 13.038 0 0 0 .043 13.1c.066 7.18 5.984 12.998 13.162 12.998 7.117 0 13.018-5.836 13.018-13.021 0-7.228-5.877-13.077-13.018-13.034zm1.245 16.918a3.437 3.437 0 0 1-4.864 0 3.44 3.44 0 0 1 0-4.865 3.438 3.438 0 0 1 4.864 0 3.44 3.44 0 0 1 0 4.865z",
    hoverClass: "hover:text-[#2962FF] hover:border-[#2962FF]/40",
  },
  {
    href: "mailto:admin@mayankcodes.dev",
    label: "Email",
    path: "M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z",
    hoverClass: "hover:text-[#EA4335] hover:border-[#EA4335]/40",
  },
  {
    href: "https://drive.google.com/file/d/1HH8bHTrCKS_YGufdW8zs5rgTZcf6xIp8/view?usp=sharing",
    label: "Resume",
    path: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6zm2-5h8v1.5H8V15zm0-3h8v1.5H8V12zm0-3h4v1.5H8V9z",
    hoverClass: "hover:text-[#0F9D58] hover:border-[#0F9D58]/40",
  },
];

/* ─── Music equalizer bar stagger offsets & calm paused heights ─── */
const MUSIC_BAR_DELAYS = ["0s", "-0.18s", "-0.36s", "-0.54s"] as const;
const MUSIC_BAR_PAUSED_HEIGHTS = ["28%", "44%", "34%", "24%"] as const;

/* ─── Fade-up variant helper ─── */
const fadeUp = (delay = 0) => ({
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay } },
});

/* ─── CountUp hook ─── */
function useCountUp(target: number, duration = 1400, trigger = true) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!target || !trigger) {
      if (!trigger) setCount(0);
      return;
    }
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      // easeOutExpo
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, trigger]);
  return count;
}

/* ─── Section wrapper (scroll-triggered) ─── */
function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.section
      ref={ref}
      id={id}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.09 } } }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const heroRightRef = useRef<HTMLDivElement>(null);
  const heroPhotoRef = useRef<HTMLDivElement>(null);
  const stats = useHeroStats();

  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useInView(statsRef, { once: true });

  const [loaderDone, setLoaderDone] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [isDesktopEmail, setIsDesktopEmail] = useState(false);
  const [isTerminalFullScreen, setIsTerminalFullScreen] = useState(false);
  const [terminalCommand, setTerminalCommand] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const manualPausedRef = useRef(false);
  const loaderDoneRef = useRef(false);
  const musicPlayingRef = useRef(false);
  const detachAudioUnlockRef = useRef<(() => void) | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const isMobileOrTablet =
      isCoarsePointer ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
      (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    setIsDesktopEmail(!isMobileOrTablet);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard?.writeText("admin@mayankcodes.dev");
    } catch {
      // Clipboard API may be blocked in non-secure/restricted contexts
    }
    setEmailCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setEmailCopied(false), 2000);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      if ((window as Window & { __loaderFinished?: boolean }).__loaderFinished) {
        setLoaderDone(true);
        return;
      }
      const handleLoaderFinished = () => setLoaderDone(true);
      window.addEventListener("loaderFinished", handleLoaderFinished);
      return () => window.removeEventListener("loaderFinished", handleLoaderFinished);
    }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && typeof detail === "object") {
        if (detail.command) setTerminalCommand(String(detail.command));
        setIsTerminalFullScreen(detail.open ?? true);
      } else {
        setIsTerminalFullScreen(detail === true ? true : (prev: boolean) => !prev);
      }
    };
    window.addEventListener("toggle-terminal-fullscreen", handler);

    // Handle cross-page terminal handoff from Command Palette
    if (typeof window !== "undefined") {
      const pendingCmd = sessionStorage.getItem("pendingTerminalCommand");
      const pendingOpen = sessionStorage.getItem("pendingTerminalOpen");
      if (pendingCmd) {
        sessionStorage.removeItem("pendingTerminalCommand");
        setTerminalCommand(pendingCmd);
        setIsTerminalFullScreen(true);
      } else if (pendingOpen) {
        sessionStorage.removeItem("pendingTerminalOpen");
        setIsTerminalFullScreen(true);
      }
    }

    return () => window.removeEventListener("toggle-terminal-fullscreen", handler);
  }, []);

  // Preload audio and attempt immediate playback on open; retry on first interaction or loader finish if policy-blocked
  useEffect(() => {
    const audio = new Audio("/music.mp3");
    audio.loop = true;
    audio.volume = 0.35;
    audio.preload = "auto";
    audio.load();
    audioRef.current = audio;

    const detachUnlock = () => {
      window.removeEventListener("pointerdown", onGestureUnlock, { capture: true });
      window.removeEventListener("pointerup", onGestureUnlock, { capture: true });
      window.removeEventListener("click", onGestureUnlock, { capture: true });
      window.removeEventListener("touchstart", onGestureUnlock, { capture: true });
      window.removeEventListener("keydown", onGestureUnlock, { capture: true });
    };
    detachAudioUnlockRef.current = detachUnlock;

    const startPlayback = () => {
      if (manualPausedRef.current || !audioRef.current) return;
      audio.muted = false;
      audio
        .play()
        .then(() => {
          musicPlayingRef.current = true;
          setMusicPlaying(true);
          detachUnlock();
        })
        .catch(() => {});
    };

    const onGestureUnlock = (e: Event) => {
      if (manualPausedRef.current || musicPlayingRef.current || !audioRef.current) return;
      const target = e.target as Element | null;
      if (target?.closest?.('[data-music-toggle="true"]')) return;
      startPlayback();
    };

    const syncPlayingState = () => {
      const active = !audio.paused && !audio.muted;
      musicPlayingRef.current = active;
      setMusicPlaying(active);
    };

    audio.addEventListener("playing", syncPlayingState);
    audio.addEventListener("pause", syncPlayingState);
    audio.addEventListener("ended", syncPlayingState);
    audio.addEventListener("volumechange", syncPlayingState);

    window.addEventListener("pointerdown", onGestureUnlock, { passive: true, capture: true });
    window.addEventListener("pointerup", onGestureUnlock, { passive: true, capture: true });
    window.addEventListener("click", onGestureUnlock, { passive: true, capture: true });
    window.addEventListener("touchstart", onGestureUnlock, { passive: true, capture: true });
    window.addEventListener("keydown", onGestureUnlock, { passive: true, capture: true });

    // Try auto-playing immediately as soon as the portfolio opens
    startPlayback();

    return () => {
      detachUnlock();
      detachAudioUnlockRef.current = null;
      audio.removeEventListener("playing", syncPlayingState);
      audio.removeEventListener("pause", syncPlayingState);
      audio.removeEventListener("ended", syncPlayingState);
      audio.removeEventListener("volumechange", syncPlayingState);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
      musicPlayingRef.current = false;
    };
  }, []);

  // Retry auto-start once boot loader finishes if not yet playing
  useEffect(() => {
    loaderDoneRef.current = loaderDone;
    if (!loaderDone || manualPausedRef.current || musicPlayingRef.current) return;
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused && audio.muted) {
      audio.currentTime = 0;
      audio.muted = false;
      musicPlayingRef.current = true;
      setMusicPlaying(true);
      detachAudioUnlockRef.current?.();
      return;
    }

    if (audio.paused) {
      audio.muted = false;
      audio
        .play()
        .then(() => {
          musicPlayingRef.current = true;
          setMusicPlaying(true);
          detachAudioUnlockRef.current?.();
        })
        .catch(() => {
          musicPlayingRef.current = false;
          setMusicPlaying(false);
        });
    }
  }, [loaderDone]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicPlaying) {
      manualPausedRef.current = true;
      musicPlayingRef.current = false;
      audio.pause();
      setMusicPlaying(false);
    } else {
      manualPausedRef.current = false;
      audio.muted = false;
      audio
        .play()
        .then(() => {
          musicPlayingRef.current = true;
          setMusicPlaying(true);
          detachAudioUnlockRef.current?.();
        })
        .catch(() => {});
    }
  };

  // Animated stat counters (count up from 0 when data loads, element is in view, and loader finishes)
  const problemsCount      = useCountUp(stats.loading ? 0 : stats.problemsRaw,      1400, statsInView && !stats.loading && loaderDone);
  const contributionsCount = useCountUp(stats.loading ? 0 : stats.contributionsRaw, 1400, statsInView && !stats.loading && loaderDone);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--mouse-x", `${x}%`);
    e.currentTarget.style.setProperty("--mouse-y", `${y}%`);
    e.currentTarget.style.setProperty("--spotlight-opacity", "1");
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--spotlight-opacity", "0");
  };

  useLayoutEffect(() => {
    // Hero entrance animation scoped to gsap.context for clean React StrictMode teardown
    if (!heroRightRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(heroRightRef.current, { opacity: 0, y: 32, duration: 0.8, ease: "power3.out" });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="w-full bg-black overflow-x-clip">
      <Navbar />
      {/* ── White content wrapper — scales via CSS scroll-driven animation ── */}
      <div
        className="relative w-full bg-[#F5F3F0] text-[#0a0a0a] overflow-clip footer-scale-wrapper"
        style={{ transformOrigin: "bottom center" }}
      >

      {/* ══════════════════════════ HERO + SKILLS (Unified surface, zero split) ══════════════════════════ */}
      <div className="relative w-full bg-[#F5F3F0]">
        {/* Continuous background grid across Hero and Skills */}
        <div className="absolute inset-0 bg-grid opacity-[0.18] pointer-events-none" aria-hidden />

      {/* ══════════════════════════ HERO ══════════════════════════ */}
      <main
        id="hero"
        className="relative w-full"
        style={{ minHeight: "100dvh" }}
      >
        {/* Main grid: [sidebar] | content | photo */}
        <div
          className="relative mx-auto max-w-[1600px] grid grid-cols-1 lg:grid-cols-[560px_1fr] xl:grid-cols-[72px_650px_1fr] 2xl:grid-cols-[72px_700px_1fr]"
          style={{ minHeight: "100dvh" }}
        >

          {/* ── SIDEBAR — vertical labels & line (xl+ only) ── */}
          <div className="hidden xl:flex flex-col items-center justify-center border-r border-neutral-100 select-none font-mono relative" style={{ height: "100dvh", position: "sticky", top: 0 }}>
            <div className="flex flex-col items-center gap-24">
              {/* Static label */}
              <span className="uppercase tracking-[0.22em] -rotate-90 whitespace-nowrap origin-center text-neutral-400 text-[9px]">
                Full-Stack Developer
              </span>

              {/* Vertical line below */}
              <div className="w-px h-24 bg-neutral-300" />
            </div>
          </div>

          {/* ── CONTENT COLUMN ── */}
          <div ref={heroRightRef} className="flex flex-col justify-between pt-32 pb-12 lg:pt-40 lg:pb-16 z-10 px-6 sm:px-8 md:px-14 lg:pl-12 lg:pr-6 xl:pl-14 xl:pr-8 relative h-full">
            <div className="flex-1 flex flex-col justify-center">
              {/* Live stats row */}
              <motion.div
                ref={statsRef}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-8 sm:gap-10 mb-12 lg:mb-16"
              >
                <div className="flex flex-col group cursor-default">
                  <span className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#0a0a0a] leading-none tabular-nums">
                    {stats.loading ? "—" : `${problemsCount}${stats.problemsIsFallback ? "+" : ""}`}
                  </span>
                  <span className="text-[12.5px] font-sans text-neutral-400 uppercase tracking-[0.18em] mt-2">
                    Problems
                  </span>
                </div>
                <div className="flex flex-col group cursor-default">
                  <span className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#0a0a0a] leading-none tabular-nums">
                    {stats.loading ? "—" : `${contributionsCount}${stats.contributionsIsFallback ? "+" : ""}`}
                  </span>
                  <span className="text-[12.5px] font-sans text-neutral-400 uppercase tracking-[0.18em] mt-2">
                    Contributions
                  </span>
                </div>
              </motion.div>

              {/* Giant Hello + compact wave hand (waves 3.5s, waits 5s, repeats while Hero is open) */}
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <h1
                  className="inline-flex items-center whitespace-nowrap gap-[0.08em] font-black tracking-[-0.04em] leading-[0.88] text-[#0a0a0a] select-none text-[clamp(4.75rem,18.5vw,9rem)] sm:text-[9.5rem] md:text-[10.75rem] lg:text-[10.5rem] xl:text-[12.25rem] 2xl:text-[13.5rem]"
                >
                  <span>Hello</span>
                  <motion.span
                    animate={
                      loaderDone
                        ? { rotate: [0, -18, 18, -15, 15, -12, 12, -8, 6, 0] }
                        : { rotate: 0 }
                    }
                    transition={
                      loaderDone
                        ? {
                            duration: 3.5,
                            ease: "easeInOut",
                            repeat: Infinity,
                            repeatDelay: 5,
                            delay: 0.2,
                          }
                        : { duration: 0 }
                    }
                    className="inline-block flex-shrink-0 text-[0.36em] leading-none mb-[0.02em]"
                    aria-hidden="true"
                    style={{
                      transformOrigin: "70% 80%",
                    }}
                  >
                    👋
                  </motion.span>
                </h1>
              </motion.div>

              {/* Static subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 text-neutral-500 text-[17px] sm:text-lg md:text-[19px] xl:text-[20px] leading-relaxed font-sans font-light sm:whitespace-nowrap"
              >
                I&apos;m Mayank, a software tinkerer obsessed with craft.
              </motion.p>

              {/* Social icons */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 flex items-center flex-wrap gap-2.5"
              >
                {SOCIALS.map(({ href, label, path, hoverClass }) => {
                  const isEmail = href.startsWith("mailto:");
                  const resolvedHref =
                    isEmail && isDesktopEmail
                      ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                          href.slice("mailto:".length)
                        )}`
                      : href;
                  const openNewTab = resolvedHref.startsWith("http");
                  return (
                    <div key={label} className="relative group/tip">
                      <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0a0a0a] px-2 py-1 text-[10px] font-mono text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 z-50 font-sans">
                        {label}
                      </span>
                      <motion.a
                        href={resolvedHref}
                        target={openNewTab ? "_blank" : undefined}
                        rel={openNewTab ? "noopener noreferrer" : undefined}
                        aria-label={isEmail ? "Send email to admin@mayankcodes.dev" : label}
                        whileHover={{ scale: 1.09, y: -2 }}
                        whileTap={{ scale: 0.92 }}
                        transition={{ type: "spring", stiffness: 520, damping: 24 }}
                        className={`grid size-10 place-items-center rounded-xl border border-neutral-200 bg-[#F5F3F0] text-neutral-500 transition-colors duration-200 shadow-sm hover:shadow-md ${hoverClass}`}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" className="size-[15px]" aria-hidden>
                          <path d={path} />
                        </svg>
                      </motion.a>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </div>

          {/* ── PHOTO COLUMN — sticky, fills viewport height ── */}
          <div
            ref={heroPhotoRef}
            className="relative hidden lg:block group/hero"
            style={{ position: "sticky", top: 0, height: "100dvh", alignSelf: "end", overflow: "hidden" }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <motion.div
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              {/* Layer 1: Base Grayscale Image */}
              <Image
                src="/images/mayank-hero-cropped.webp"
                alt="Mayank — Base Grayscale"
                fill
                priority
                sizes="(max-width: 1024px) 0px, 60vw"
                className="absolute inset-0 w-full h-full object-contain object-[right_bottom] scale-[1.08] translate-y-[100px] origin-bottom-right filter grayscale contrast-[1.05] brightness-[0.98]"
              />

              {/* Layer 2: Colorful Foreground Image with vertical cylindrical spotlight mask */}
              <div
                className="absolute inset-0"
                style={{
                  opacity: "var(--spotlight-opacity, 0)",
                  transition: "opacity 800ms cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                <Image
                  src="/images/mayank-hero-cropped.webp"
                  alt="Mayank — Colorful Spotlight"
                  fill
                  priority
                  sizes="(max-width: 1024px) 0px, 60vw"
                  className="absolute inset-0 w-full h-full object-contain object-[right_bottom] scale-[1.08] translate-y-[100px] origin-bottom-right filter contrast-[1.05] brightness-[0.98]"
                  style={{
                    maskImage: "linear-gradient(to right, transparent calc(var(--mouse-x, 50%) - 160px), black calc(var(--mouse-x, 50%) - 40px), black calc(var(--mouse-x, 50%) + 40px), transparent calc(var(--mouse-x, 50%) + 160px))",
                    WebkitMaskImage: "linear-gradient(to right, transparent calc(var(--mouse-x, 50%) - 160px), black calc(var(--mouse-x, 50%) - 40px), black calc(var(--mouse-x, 50%) + 40px), transparent calc(var(--mouse-x, 50%) + 160px))",
                  }}
                />
              </div>

              {/* Left edge gradient — blends into warm white (matches page bg #F5F3F0) */}
              <div className="absolute inset-y-0 left-0 w-40 bg-gradient-to-r from-[#F5F3F0] to-transparent z-10 pointer-events-none" />
              {/* Bottom fade */}
              <div className="absolute inset-x-0 bottom-0 h-44 z-10 pointer-events-none" style={{ background: "linear-gradient(to top, #F5F3F0 0%, rgba(245,243,240,0.7) 60%, transparent 100%)" }} />
              {/* Top fade — subtle */}
              <div className="absolute inset-x-0 top-0 h-12 z-10 pointer-events-none" style={{ background: "linear-gradient(to bottom, rgba(245,243,240,0.4) 0%, transparent 100%)" }} />

              {/* Year label — top right */}
              <div className="absolute top-6 right-6 z-20 font-mono text-[10px] text-neutral-400 uppercase tracking-widest">
                2026
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      {/* ══════════════════════════ SKILLS ══════════════════════════ */}
      <SkillsSection />
      </div>

      {/* ══════════════════════════ DEV ACTIVITY (Pure white + Figma dot board) ══════════════════════════ */}
      <Section className="relative border-t border-neutral-200/70 bg-white" id="github-activity">
        <div className="absolute inset-0 bg-dots opacity-80 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-6xl px-6 md:px-8 py-16 md:py-20">
          <motion.div variants={fadeUp(0)} className="mb-10">
            <p className="eyebrow mb-2">Activity</p>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Dev Activity</h2>
          </motion.div>

          {/* GitHub heatmap */}
          <motion.div variants={fadeUp(0.1)} className="mb-6">
            <GitHubCalendar />
          </motion.div>

          {/* LeetCode heatmap — same card, same renderer, different theme */}
          <motion.div variants={fadeUp(0.15)} className="mb-6">
            <LeetCodeCalendar />
          </motion.div>

          {/* Problems solved & GitHub summary cards */}
          <motion.div variants={fadeUp(0.2)} className="grid sm:grid-cols-2 gap-4">
            {/* Codolio problems solved card */}
            <motion.div
              variants={fadeUp(0.2)}
              whileHover={{ y: -3, transition: { type: "spring", stiffness: 450, damping: 26 } }}
              className="relative overflow-hidden rounded-xl border border-neutral-200/90 bg-[#FAF9F6] p-5 shadow-[0_4px_20px_-6px_rgba(10,10,10,0.07)] flex items-center justify-between gap-4 transition-shadow hover:shadow-[0_12px_28px_-6px_rgba(10,10,10,0.12)]"
            >
              {/* Subtle Codolio-inspired amber matrix + warm glow pattern (low opacity background texture) */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "radial-gradient(ellipse at 92% 35%, rgba(249,115,22,0.11) 0%, transparent 65%), radial-gradient(circle, rgba(245,158,11,0.16) 1px, transparent 1px)",
                  backgroundSize: "100% 100%, 14px 14px",
                  maskImage: "linear-gradient(to left, rgba(0,0,0,0.9) 0%, transparent 72%)",
                  WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.9) 0%, transparent 72%)",
                }}
              />
              <div className="relative z-10 min-w-0">
                <p className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#0a0a0a] tabular-nums">
                  {stats.problems}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  DSA problems solved across platforms
                </p>
              </div>
              <motion.a
                href="https://codolio.com/profile/mayankcodes-dev"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Codolio profile"
                title="Codolio profile"
                whileHover={{ scale: 1.08, y: -1 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 480, damping: 24 }}
                className="relative z-10 grid size-11 flex-shrink-0 place-items-center rounded-xl border border-neutral-200/90 bg-white shadow-xs hover:border-neutral-400 hover:shadow-sm transition-colors"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/codolio-logo.svg"
                  alt="Codolio"
                  className="size-6 object-contain"
                />
              </motion.a>
            </motion.div>

            {/* GitHub contributions card */}
            <motion.div
              variants={fadeUp(0.25)}
              whileHover={{ y: -3, transition: { type: "spring", stiffness: 450, damping: 26 } }}
              className="relative overflow-hidden rounded-xl border border-neutral-200/90 bg-[#FAF9F6] p-5 shadow-[0_4px_20px_-6px_rgba(10,10,10,0.07)] flex items-center justify-between gap-4 transition-shadow hover:shadow-[0_12px_28px_-6px_rgba(10,10,10,0.12)]"
            >
              {/* Subtle GitHub-inspired contribution tile & grid pattern (low opacity background texture) */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Crect x='2' y='2' width='8' height='8' rx='2' fill='%232da44e' fill-opacity='0.14'/%3E%3Crect x='14' y='2' width='8' height='8' rx='2' fill='%239be9a8' fill-opacity='0.18'/%3E%3Crect x='26' y='2' width='8' height='8' rx='2' fill='%232da44e' fill-opacity='0.06'/%3E%3Crect x='2' y='14' width='8' height='8' rx='2' fill='%2340c463' fill-opacity='0.12'/%3E%3Crect x='14' y='14' width='8' height='8' rx='2' fill='%232da44e' fill-opacity='0.05'/%3E%3Crect x='26' y='14' width='8' height='8' rx='2' fill='%2340c463' fill-opacity='0.15'/%3E%3Crect x='2' y='26' width='8' height='8' rx='2' fill='%232da44e' fill-opacity='0.06'/%3E%3Crect x='14' y='26' width='8' height='8' rx='2' fill='%2340c463' fill-opacity='0.16'/%3E%3Crect x='26' y='26' width='8' height='8' rx='2' fill='%239be9a8' fill-opacity='0.14'/%3E%3C/svg%3E\")",
                  backgroundSize: "36px 36px",
                  maskImage: "linear-gradient(to left, rgba(0,0,0,0.85) 0%, transparent 72%)",
                  WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,0.85) 0%, transparent 72%)",
                }}
              />
              <div className="relative z-10 min-w-0">
                <p className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#0a0a0a] tabular-nums">
                  {stats.contributions}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Total contributions across multiple repos
                </p>
              </div>
              <motion.a
                href="https://github.com/mayankcodes-dev"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open GitHub profile"
                title="GitHub profile"
                whileHover={{ scale: 1.08, y: -1 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 480, damping: 24 }}
                className="relative z-10 grid size-11 flex-shrink-0 place-items-center rounded-xl border border-neutral-200/90 bg-white text-[#0a0a0a] shadow-xs hover:border-neutral-400 hover:shadow-sm transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="size-[22px]" aria-hidden>
                  <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.341-3.369-1.341-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.268 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.026 2.747-1.026.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.933.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.741 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                </svg>
              </motion.a>
            </motion.div>
          </motion.div>
        </div>
      </Section>

      {/* ══════════════════════════ PROJECTS ══════════════════════════ */}
      <ProjectsSection />

      {/* ══════════════════════════ CERTIFICATIONS (Pure white + Figma dot board) ══════════════════════════ */}
      <Section className="relative border-t border-neutral-200/70 bg-white" id="certs">
        <div className="absolute inset-0 bg-dots opacity-80 pointer-events-none" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-6 md:px-8 py-20 md:py-28 z-10">
          <motion.div variants={fadeUp(0)} className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Certifications</p>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">Proof of learning</h2>
            </div>
            <a
              href="https://www.linkedin.com/in/mayankcodes-dev/details/certifications/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-[#0a0a0a] transition-colors"
            >
              View all certificates <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
          </motion.div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.map((cert, i) => (
              <CertificateCard key={cert.id} cert={cert} variants={fadeUp(i * 0.06)} />
            ))}
          </div>
        </div>
      </Section>

      {/* ══════════════════════════ CONTACT CTA ══════════════════════════ */}
      <Section id="contact" className="relative border-t border-neutral-200/70 bg-[#F5F3F0]">
        <div className="absolute inset-0 bg-grid opacity-[0.18] pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-6xl px-6 md:px-8 py-24 md:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">

            {/* ── Left: copy + action buttons inside matching Bento Card ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.05 }}
            >
              <p className="eyebrow mb-4">Let&apos;s connect</p>
              <h2 className="font-extrabold tracking-tighter text-[#0a0a0a]" style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}>
                Ready to build{" "}<br />something great?
              </h2>
              <p className="mt-5 text-neutral-500 text-base leading-relaxed max-w-md">
                Excited to connect with the amazing folks &amp; builders out there.
              </p>

              {/* Buttons: Email Copy + WhatsApp Chat */}
              <div className="mt-8 flex flex-wrap gap-3">
                {/* Email button — hover copy scroll animation, no default mailto launch */}
                <button
                  onClick={copyEmail}
                  className="group relative block h-[48px] w-[260px] overflow-hidden rounded-xl border border-[#0a0a0a] bg-[#0a0a0a] text-white text-sm font-semibold shadow-sm transition-colors hover:bg-neutral-800 text-left cursor-pointer"
                  id="cta-email"
                >
                  <div
                    className={`flex flex-col w-full transition-transform duration-300 ease-in-out ${
                      emailCopied ? "-translate-y-2/3" : "group-hover:-translate-y-1/3"
                    }`}
                    style={{ height: "144px" }}
                  >
                    {/* State 1: Default (Email Address) */}
                    <div className="h-[48px] flex items-center justify-center gap-2 px-4">
                      <Mail className="size-4 text-white/90" />
                      <span className="font-mono text-xs sm:text-sm">admin@mayankcodes.dev</span>
                    </div>
                    {/* State 2: Hover (Copy Action) */}
                    <div className="h-[48px] flex items-center justify-center gap-2 px-4 text-neutral-300">
                      <Copy className="size-4" />
                      <span>Copy to clipboard</span>
                    </div>
                    {/* State 3: Clicked (Copied Success) */}
                    <div className="h-[48px] flex items-center justify-center gap-2 px-4 text-emerald-400">
                      <Check className="size-4 text-emerald-400" />
                      <span>Copied email!</span>
                    </div>
                  </div>
                </button>

                {/* WhatsApp button — green */}
                <a
                  href="https://wa.me/message/4BKKNWXBQUQ7G1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="micro-spring flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold shadow-sm hover:shadow-md h-[48px]"
                  id="cta-whatsapp"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden>
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                  </svg>
                  Chat on WhatsApp
                </a>
              </div>
            </motion.div>

            {/* ── Right: Google Map ── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="flex flex-col gap-3"
            >
              {/* Header row: LOCATION label + city */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest mb-0.5">Location</p>
                  <p className="text-base font-bold text-[#0a0a0a]">Based in Lucknow, India</p>
                </div>
              </div>

              {/* Map card */}
              <div
                className="relative overflow-hidden rounded-2xl border border-neutral-200/90 bg-[#FAF9F6] shadow-[0_12px_32px_-8px_rgba(10,10,10,0.12)]"
                style={{ height: "380px" }}
              >
                {/* Blue glowing pulse — centered on embed location */}
                <div
                  aria-hidden
                  className="absolute z-10 pointer-events-none flex items-center justify-center size-10"
                  style={{ top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}
                >
                  <span className="absolute inline-flex rounded-full bg-blue-400 opacity-60 animate-ping size-9" />
                  <span className="relative inline-flex rounded-full bg-blue-500 shadow-[0_0_16px_6px_rgba(59,130,246,0.55)] size-3.5" />
                </div>

                <iframe
                  title="Mayank's location — Krishna Nagar, Lucknow"
                  src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d14245.368439659092!2d80.88758535!3d26.797233399999996!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sin!4v1777930972403!5m2!1sen!2sin"
                  width="100%"
                  height="100%"
                  style={{ border: 0, filter: "grayscale(0.1) contrast(1.05) saturate(0.9)", pointerEvents: "none" }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />

                {/* Bottom-left "Open in Maps" overlay button */}
                <a
                  href="https://maps.app.goo.gl/WHHrY1Vy3UARDXgC8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F3F0] border border-neutral-200 shadow-sm text-xs font-semibold text-[#0a0a0a] hover:shadow-md hover:border-neutral-400 transition-all"
                >
                  Open in Maps <ExternalLink className="size-3" />
                </a>
              </div>
            </motion.div>

          </div>
        </div>
      </Section>

      </div>

      {/* Music toggle button - above terminal launcher */}
      <button
        data-music-toggle="true"
        className="micro-spring flex fixed bottom-[4.25rem] md:bottom-[4.75rem] right-4 md:right-6 z-40 items-center justify-center h-11 w-11 md:h-12 md:w-12 rounded-full bg-[#0a0a0a] text-white shadow-lg hover:bg-neutral-800 hover:scale-105 border border-neutral-700/60"
        title={musicPlaying ? "Pause music" : "Play music"}
        aria-label={musicPlaying ? "Pause background music" : "Play background music"}
        onClick={toggleMusic}
      >
        <span className="flex items-end gap-[2.5px] h-4" aria-hidden>
          {MUSIC_BAR_PAUSED_HEIGHTS.map((pausedHeight, idx) => (
            <span
              key={idx}
              className={`w-[3px] rounded-sm origin-bottom transition-all duration-300 ${
                musicPlaying ? "h-full bg-white music-wave-bar" : "bg-white/55"
              }`}
              style={
                musicPlaying
                  ? { animationDelay: MUSIC_BAR_DELAYS[idx] }
                  : { height: pausedHeight }
              }
            />
          ))}
        </span>
      </button>

      {/* Terminal launcher - bottom-right (mobile + desktop) */}
      <button
        className="micro-spring flex fixed bottom-4 md:bottom-6 right-4 md:right-6 z-40 items-center justify-center h-11 w-11 md:h-12 md:w-12 rounded-full bg-[#0a0a0a] text-white shadow-lg hover:bg-neutral-800 hover:scale-105 border border-neutral-700/60"
        title="Open AI Terminal"
        aria-label="Open AI Terminal fullscreen"
        onClick={() => window.dispatchEvent(new CustomEvent("toggle-terminal-fullscreen", { detail: true }))}
      >
        <Terminal className="size-5" />
      </button>

      {/* Fullscreen Terminal Overlay */}
      <AnimatePresence>
        {isTerminalFullScreen && (
          <CliAssistant
            isFullScreen={isTerminalFullScreen}
            initialCommand={terminalCommand}
            onInitialCommandConsumed={() => setTerminalCommand(null)}
            onExitFullScreen={() => setIsTerminalFullScreen(false)}
          />
        )}
      </AnimatePresence>

      <Footer ref={footerRef} />

    </div>
  );
}
