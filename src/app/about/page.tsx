"use client";

import { useRef } from "react";
import { motion, useInView, type Variants } from "framer-motion";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Download, ExternalLink, Award, ArrowRight,
  Code2, Zap, Users, MapPin, GraduationCap, Briefcase,
} from "lucide-react";
import SiteNav from "@/components/layout/site-nav";
import { Footer } from "@/components/sections/footer";
import FooterScrollWrapper from "@/components/shared/footer-scroll-wrapper";
import CertificateCard from "@/components/shared/certificate-card";
import { certificates } from "@/data/certificates";
import { ABOUT_TIMELINE, PROFILE } from "@/data/profile";

/* Unified server-proxied calendars (shared with homepage) */
const GitHubCalendar = dynamic(
  () => import("@/components/shared/github-calendar-wrapper"),
  {
    ssr: false,
    loading: () => <div className="h-[172px] animate-pulse rounded-xl border border-neutral-200 bg-[#F5F3F0]" />,
  }
);

const LeetCodeCalendar = dynamic(
  () => import("@/components/shared/leetcode-calendar-wrapper"),
  {
    ssr: false,
    loading: () => <div className="h-[172px] animate-pulse rounded-xl border border-neutral-200 bg-[#F5F3F0]" />,
  }
);

const TIMELINE_ICONS = {
  work: Briefcase,
  speed: Zap,
  code: Code2,
  edu: GraduationCap,
} as const;

const values = [
  {
    icon: Code2,
    title: "Craft over speed",
    desc: "I care about the details — typography, spacing, animation timing. Good enough isn't good enough.",
  },
  {
    icon: Zap,
    title: "Ship, then polish",
    desc: "Get it working first, then make it beautiful. Ship early, iterate fast.",
  },
  {
    icon: Users,
    title: "Code is communication",
    desc: "Clear variable names and well-structured components are a form of respect for future maintainers.",
  },
];

const fadeUp = (delay = 0): Variants => ({
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const, delay } },
});

function AnimatedSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref    = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.section
      ref={ref}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/* --- Page -------------------------------------------------------- */
export default function About() {
  return (
    <>
      <SiteNav />
      <FooterScrollWrapper footer={<Footer />}>
        <main className="min-h-screen bg-[#F5F3F0] text-[#0a0a0a]">

        {/* ---- HERO ---- */}
        <section className="relative bg-[#EFECE7]">
          <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" aria-hidden />
          <div className="relative z-10 mx-auto max-w-4xl px-6 md:px-8 pb-12 pt-24 md:pt-28">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}
            >
              <motion.div variants={fadeUp(0)}>
                <span className="eyebrow">About me</span>
              </motion.div>

              <motion.h1
                variants={fadeUp(0.05)}
                className="mt-4 text-balance font-extrabold tracking-tighter"
                style={{ fontSize: "clamp(2.25rem, 5vw, 3.5rem)" }}
              >
                The Developer Behind
                <span className="text-neutral-400"> the Code</span>
              </motion.h1>

              <motion.div variants={fadeUp(0.08)} className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
                <MapPin className="size-4 text-neutral-400" />
                {PROFILE.location}
              </motion.div>

              <motion.p
                variants={fadeUp(0.1)}
                className="mt-5 max-w-2xl text-pretty text-base md:text-lg leading-relaxed text-neutral-500"
              >
                Hi, I&apos;m <strong className="text-[#0a0a0a] font-semibold">{PROFILE.shortName}</strong> &mdash;{" "}
                {PROFILE.aboutBio}
              </motion.p>

              <motion.div variants={fadeUp(0.15)} className="mt-8 flex flex-wrap gap-3">
                <a
                  href={PROFILE.links.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  <Download className="size-4" />
                  Download Resume
                </a>
                <Link href="/#contact" className="btn btn-outline">
                  Let&apos;s work together
                  <ArrowRight className="size-4" />
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ---- VALUES ---- */}
        <AnimatedSection className="border-t border-neutral-100">
          <div className="mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-8">
              What I Stand For
            </motion.p>
            <div className="grid gap-4 sm:grid-cols-3">
              {values.map(({ icon: Icon, title, desc }, i) => (
                <motion.div
                  key={title}
                  variants={fadeUp(i * 0.08)}
                  className="card-eng p-6"
                >
                  <div className="mb-4 grid size-9 place-items-center rounded-lg bg-neutral-50 border border-neutral-200">
                    <Icon className="size-4 text-neutral-600" />
                  </div>
                  <p className="font-semibold text-[#0a0a0a] text-[15px]">{title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-500">{desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ---- TIMELINE ---- */}
        <AnimatedSection className="relative border-t border-neutral-100 bg-[#EFECE7]">
          <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" aria-hidden />
          <div className="relative z-10 mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-8">
              My Journey
            </motion.p>

            <div className="relative space-y-10 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-neutral-200">
              {ABOUT_TIMELINE.map(({ year, title, kind, description }, i) => {
                const Icon = TIMELINE_ICONS[kind];
                return (
                  <motion.div key={year} variants={fadeUp(i * 0.12)} className="relative pl-9">
                    <span className="absolute left-0 top-1.5 flex size-3 items-center justify-center rounded-full border-2 border-[#0a0a0a] bg-[#F5F3F0]" />
                    <div className="flex items-center gap-2">
                      <Icon className="size-4 text-neutral-400" />
                      <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">{year}</p>
                    </div>
                    <p className="mt-1 font-semibold text-[#0a0a0a]">{title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">{description}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </AnimatedSection>

        {/* ---- GITHUB CONTRIBUTION GRAPH ---- */}
        <AnimatedSection className="border-t border-neutral-100">
          <div className="mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-2">
              GitHub Activity
            </motion.p>
            <motion.p variants={fadeUp(0.05)} className="mb-8 text-sm text-neutral-500">
              Contributions from{" "}
              <a
                href={PROFILE.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0a0a0a] font-medium hover:underline underline-offset-2"
              >
                @mayankcodes-dev
              </a>
            </motion.p>
            <motion.div variants={fadeUp(0.1)}>
              <GitHubCalendar />
            </motion.div>
          </div>
        </AnimatedSection>

        {/* ---- LEETCODE STATS ---- */}
        <AnimatedSection className="relative border-t border-neutral-100 bg-[#EFECE7]">
          <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" aria-hidden />
          <div className="relative z-10 mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-2">
              LeetCode Progress
            </motion.p>
            <motion.p variants={fadeUp(0.05)} className="mb-6 text-sm text-neutral-500">
              Problem-solving on{" "}
              <a
                href={PROFILE.links.leetcode}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0a0a0a] font-medium hover:underline underline-offset-2"
              >
                LeetCode @mayankcodes-dev
              </a>{" "}
              &middot;{" "}
              <a
                href={PROFILE.links.codolio}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0a0a0a] font-medium hover:underline underline-offset-2"
              >
                Codolio
              </a>
            </motion.p>
            <motion.div variants={fadeUp(0.1)}>
              <LeetCodeCalendar />
            </motion.div>
          </div>
        </AnimatedSection>

        {/* ---- CERTIFICATIONS TEASER ---- */}
        <AnimatedSection className="border-t border-neutral-100">
          <div className="mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-8">
              Certifications
            </motion.p>
            <div className="grid gap-3 sm:grid-cols-2">
              {certificates.slice(0, 4).map((cert, idx) => (
                <CertificateCard
                  key={cert.id}
                  cert={cert}
                  variants={fadeUp(idx * 0.08)}
                  compactTitle
                />
              ))}
            </div>

            <motion.div variants={fadeUp(0.3)} className="mt-6">
              <Link
                href="/#certs"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0a0a0a] transition-colors"
              >
                <Award className="size-4" />
                View all {certificates.length} certificates
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>
        </AnimatedSection>

        {/* ---- SOCIAL LINKS ---- */}
        <AnimatedSection className="border-t border-neutral-100">
          <div className="mx-auto max-w-4xl px-6 md:px-8 py-16 md:py-20">
            <motion.p variants={fadeUp(0)} className="eyebrow mb-4">
              Find Me Online
            </motion.p>
            <motion.div variants={fadeUp(0.1)} className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {[
                { label: "GitHub",   href: PROFILE.links.github   },
                { label: "LinkedIn", href: PROFILE.links.linkedin },
                { label: "LeetCode", href: PROFILE.links.leetcode },
                { label: "Hashnode", href: PROFILE.links.hashnode },
              ].map(({ label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-[#0a0a0a] hover:underline underline-offset-4 transition-colors"
                >
                  {label}
                  <ExternalLink className="size-3.5 opacity-70" />
                </a>
              ))}
            </motion.div>
          </div>
        </AnimatedSection>

        </main>
      </FooterScrollWrapper>
    </>
  );
}
