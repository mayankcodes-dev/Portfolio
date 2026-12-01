/**
 * profile.ts
 * Single source of truth for personal bio, fallback stats, socials,
 * experience, and timeline used across pages, API routes, terminal, and AI context.
 */

export const STATS_FALLBACK = {
  dsaTotalSolved: 1000,
  dsaEasy: 320,
  dsaMedium: 460,
  dsaHard: 220,
  dsaActiveDays: 300,
  dsaCurrentStreak: 136,
  dsaMaxStreak: 136,
  dsaPlatforms: {
    leetcode: 432,
    codestudio: 19,
    geeksforgeeks: 76,
    codechef: 87,
    codeforces: 2,
    hackerrank: 4,
    atcoder: 0,
  },
  githubTotalContributions: 2500,
};

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location?: string;
  summary: string;
}

export const PROFILE = {
  name: "Mayank Singh",
  shortName: "Mayank",
  role: "Full-Stack Developer & AI Solutions Architect",
  headlineRole: "Full-Stack Developer",
  location: "Lucknow, Krishna Nagar, India",
  shortLocation: "Lucknow, India",
  email: "admin@mayankcodes.dev",
  bio: "A software tinkerer obsessed with the craft, specialising in Next.js, TypeScript, MERN stack, serverless cloud systems, and applied AI workflows. Solves DSA across 6+ platforms (600+ problems solved) and ships production web platforms, healthcare portals, and AI tools.",
  aboutBio:
    "Full-Stack Developer & AI Solutions Architect specialising in Next.js, TypeScript, the MERN stack, and applied AI workflows — currently building modular healthcare software at Sagora Healthcare and open to impactful engineering roles and freelance products.",
  openToWork: "Yes (full-time, internships, freelance & contract work)",
  links: {
    portfolio: "https://mayankcodes.dev",
    github: "https://github.com/mayankcodes-dev",
    linkedin: "https://www.linkedin.com/in/mayankcodes-dev/",
    leetcode: "https://leetcode.com/u/mayankcodes-dev/",
    codolio: "https://codolio.com/profile/mayankcodes-dev",
    codeyes: "https://codeyes.in/u/mayankcodes-dev",
    hashnode: "https://mayankcodes-dev.hashnode.dev/",
    whatsapp: "https://wa.me/message/4BKKNWXBQUQ7G1",
    resume: "https://drive.google.com/file/d/1HH8bHTrCKS_YGufdW8zs5rgTZcf6xIp8/view?usp=sharing",
    maps: "https://maps.app.goo.gl/WHHrY1Vy3UARDXgC8",
    directions: "https://www.google.com/maps/dir//Krishna+Nagar,+Lucknow,+Uttar+Pradesh",
  },
} as const;

export const EXPERIENCES: ExperienceItem[] = [
  {
    role: "SDE Intern",
    company: "Sagora Healthcare",
    period: "Oct 2025 – Present",
    summary:
      "Architecting a modular Hospital Information System (HIS) from scratch using orthogonal service layers to manage patient intake, clinical workflows, and billing with strict RBAC and high concurrency. Migrated the public healthcare portal to Next.js with SSR, dynamic code splitting, and WebP asset pipelines, lifting Lighthouse SEO from 82% to 99% and reducing page load latency by 62%.",
  },
  {
    role: "Software Development Intern",
    company: "Swiftly Seva Multi Utility Pvt. Ltd.",
    period: "Jun 2026 – Aug 2026",
    summary:
      "Engineered an EdTech ERP platform from scratch featuring WebRTC peer-to-peer live classes, automated test grading, cryptographic certificate verification, and AI doubt-resolution/mock interview agents. Redesigned data fetching with stale-while-revalidate caching, cutting p95 API latency by 48% and initial load time by 55%.",
  },
  {
    role: "Freelance Full-Stack Web Developer & AI Solutions Architect",
    company: "Remote",
    period: "Dec 2025 – Present",
    summary:
      "Built and deployed production full-stack web platforms, healthcare portals, and AI-automated workflows using Next.js, TypeScript, and MERN stack with end-to-end cloud infrastructure ownership, achieving sub-second loads and a 35% increase in client conversion rates.",
  },
];

export const ABOUT_TIMELINE = [
  {
    year: "Oct 2025–Present",
    title: "SDE Intern @ Sagora Healthcare & Freelance Architect",
    kind: "work" as const,
    description:
      "Architecting a modular Hospital Information System (HIS) with strict RBAC and Next.js SSR portals (99 Lighthouse SEO, 62% faster loads), alongside shipping full-stack & AI systems for freelance clients.",
  },
  {
    year: "Jun–Aug 2026",
    title: "Software Development Intern @ Swiftly Seva",
    kind: "speed" as const,
    description:
      "Engineered an EdTech ERP from scratch with WebRTC live classes, cryptographic certificate verification, AI mock-interview agents, and SWR caching (-48% p95 latency).",
  },
  {
    year: "2024–2025",
    title: "Full-Stack MERN & Open Source Tooling",
    kind: "code" as const,
    description:
      "Mastered TypeScript, Next.js App Router, Redis caching, Docker, and cloud deployments — shipping platforms like YoYo Rooms, ClinIQ, SpotSync, and publishing flight-shield on npm.",
  },
  {
    year: "2022–2023",
    title: "Started Web & Systems Programming",
    kind: "edu" as const,
    description:
      "Started with HTML, CSS, JavaScript, and DSA, then moved rapidly into React, Node.js, relational/NoSQL databases, and component-driven architecture.",
  },
];
