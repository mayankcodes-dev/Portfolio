"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Command,
  Copy,
  ExternalLink,
  FileText,
  FolderGit2,
  Mail,
  Package,
  Search,
  Sparkles,
  Terminal,
  User,
  BookOpen,
} from "lucide-react";
import { PROFILE } from "@/data/profile";
import { projects } from "@/data/projects";

interface PaletteItem {
  id: string;
  group: "Navigation" | "Assistant" | "Projects & Packages" | "Connect";
  title: string;
  subtitle?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  perform: () => void;
}

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const openTerminalWith = (command?: string) => {
    setOpen(false);
    if (pathname === "/") {
      window.dispatchEvent(
        new CustomEvent("toggle-terminal-fullscreen", {
          detail: { open: true, command: command ?? null },
        })
      );
    } else {
      if (command) {
        sessionStorage.setItem("pendingTerminalCommand", command);
      } else {
        sessionStorage.setItem("pendingTerminalOpen", "1");
      }
      router.push("/");
    }
  };

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard?.writeText(value);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const baseItems: PaletteItem[] = useMemo(() => {
    const pinnedPackages = projects.filter((p) => p.packageName && p.installCommand);
    const featuredApps = projects.filter((p) => p.isPinned && !p.packageName).slice(0, 4);

    return [
      {
        id: "ai-open-terminal",
        group: "Assistant",
        title: "Open AI Terminal",
        subtitle: "Chat with Mayank's CLI portfolio assistant",
        keywords: "terminal cli bash ai ask help",
        icon: Terminal,
        perform: () => openTerminalWith(),
      },
      {
        id: "ai-experience",
        group: "Assistant",
        title: "Ask AI: Mayank's work experience",
        subtitle: "Sagora Healthcare & Swiftly Seva summary",
        keywords: "experience internship work sagora swiftly",
        icon: Sparkles,
        perform: () => openTerminalWith("experience"),
      },
      {
        id: "nav-home",
        group: "Navigation",
        title: "Go to Home",
        subtitle: "/",
        keywords: "home hero landing",
        icon: ArrowRight,
        perform: () => {
          setOpen(false);
          router.push("/");
        },
      },
      {
        id: "nav-projects",
        group: "Navigation",
        title: "Browse All Projects",
        subtitle: `/projects (${projects.length} shipped)`,
        keywords: "projects portfolio gallery filter",
        icon: FolderGit2,
        perform: () => {
          setOpen(false);
          router.push("/projects");
        },
      },
      {
        id: "nav-about",
        group: "Navigation",
        title: "About Mayank",
        subtitle: "/about — timeline & activity",
        keywords: "about bio timeline github leetcode",
        icon: User,
        perform: () => {
          setOpen(false);
          router.push("/about");
        },
      },
      {
        id: "nav-blog",
        group: "Navigation",
        title: "Read Blog Articles",
        subtitle: "/blog — Hashnode posts",
        keywords: "blog articles writing hashnode",
        icon: BookOpen,
        perform: () => {
          setOpen(false);
          router.push("/blog");
        },
      },
      {
        id: "nav-certs",
        group: "Navigation",
        title: "Jump to Certifications",
        subtitle: "/#certs",
        keywords: "certificates credentials awards",
        icon: ArrowRight,
        perform: () => {
          setOpen(false);
          router.push("/#certs");
        },
      },
      {
        id: "nav-contact",
        group: "Navigation",
        title: "Jump to Contact",
        subtitle: "/#contact",
        keywords: "contact email whatsapp map",
        icon: ArrowRight,
        perform: () => {
          setOpen(false);
          router.push("/#contact");
        },
      },
      ...pinnedPackages.flatMap((pkg): PaletteItem[] => [
        {
          id: `pkg-copy-${pkg.id}`,
          group: "Projects & Packages",
          title: `Copy: ${pkg.installCommand}`,
          subtitle: `${pkg.title} v${pkg.packageVersion ?? "1.0.0"} on npm`,
          keywords: `${pkg.title} npm install package open source`,
          icon: Package,
          perform: () => copyText(`pkg-copy-${pkg.id}`, pkg.installCommand!),
        },
        {
          id: `pkg-open-${pkg.id}`,
          group: "Projects & Packages",
          title: `View ${pkg.title} on npm`,
          subtitle: pkg.link,
          keywords: `${pkg.title} npm registry singleflight`,
          icon: ExternalLink,
          perform: () => {
            setOpen(false);
            if (pkg.link) window.open(pkg.link, "_blank", "noopener,noreferrer");
          },
        },
      ]),
      ...featuredApps.map((p): PaletteItem => ({
        id: `proj-${p.id}`,
        group: "Projects & Packages",
        title: p.title,
        subtitle: p.link ?? p.github,
        keywords: `${p.title} ${p.technologies.join(" ")}`,
        icon: ExternalLink,
        perform: () => {
          setOpen(false);
          const target = p.link || p.github;
          if (target) window.open(target, "_blank", "noopener,noreferrer");
        },
      })),
      {
        id: "copy-email",
        group: "Connect",
        title: "Copy Email Address",
        subtitle: PROFILE.email,
        keywords: "email copy mail hire contact",
        icon: Mail,
        perform: () => copyText("copy-email", PROFILE.email),
      },
      {
        id: "open-resume",
        group: "Connect",
        title: "Open Resume",
        subtitle: "Google Drive PDF",
        keywords: "resume cv pdf hire",
        icon: FileText,
        perform: () => {
          setOpen(false);
          window.open(PROFILE.links.resume, "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "open-github",
        group: "Connect",
        title: "Open GitHub Profile",
        subtitle: "@mayankcodes-dev",
        keywords: "github code repos",
        icon: ExternalLink,
        perform: () => {
          setOpen(false);
          window.open(PROFILE.links.github, "_blank", "noopener,noreferrer");
        },
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, router]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = q
      ? baseItems.filter((item) =>
          `${item.title} ${item.subtitle ?? ""} ${item.keywords ?? ""} ${item.group}`
            .toLowerCase()
            .includes(q)
        )
      : baseItems;

    if (!q) return matched;

    return [
      ...matched,
      {
        id: "dynamic-ask-ai",
        group: "Assistant" as const,
        title: `Ask AI: "${query.trim()}"`,
        subtitle: "Open AI Terminal and ask this question",
        icon: Sparkles,
        perform: () => openTerminalWith(`ask ${query.trim()}`),
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, baseItems]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-palette", onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (filteredItems.length > 0 ? (i + 1) % filteredItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) =>
        filteredItems.length > 0 ? (i - 1 + filteredItems.length) % filteredItems.length : 0
      );
    } else if (e.key === "Enter" && filteredItems[activeIdx]) {
      e.preventDefault();
      filteredItems[activeIdx].perform();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 top-[12vh] -translate-x-1/2 z-[111] w-[92vw] max-w-xl rounded-2xl border border-neutral-200 bg-[#F5F3F0] shadow-2xl overflow-hidden"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-200 bg-[#EFECE7]/70">
              <Search className="size-4 text-neutral-400 flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Search pages, projects, npm package, or ask AI…"
                aria-label="Command search"
                className="w-full bg-transparent text-sm text-[#0a0a0a] placeholder:text-neutral-400 outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-neutral-200 bg-[#F5F3F0] px-1.5 py-0.5 font-mono text-[10px] text-neutral-500">
                ESC
              </kbd>
            </div>

            {/* Results list */}
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {filteredItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIdx;
                const isCopied = copiedId === item.id;
                const showGroupHeader =
                  idx === 0 || filteredItems[idx - 1].group !== item.group;

                return (
                  <div key={item.id}>
                    {showGroupHeader && (
                      <p className="px-3 pt-2 pb-1 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        {item.group}
                      </p>
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => item.perform()}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? "bg-[#0a0a0a] text-white"
                          : "text-[#0a0a0a] hover:bg-neutral-200/50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`size-4 flex-shrink-0 ${
                            isSelected ? "text-neutral-300" : "text-neutral-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.title}</p>
                          {item.subtitle && (
                            <p
                              className={`text-xs font-mono truncate ${
                                isSelected ? "text-neutral-400" : "text-neutral-500"
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      {isCopied ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-500 flex-shrink-0">
                          <Check className="size-3.5" />
                          Copied
                        </span>
                      ) : item.id.startsWith("pkg-copy") || item.id === "copy-email" ? (
                        <Copy
                          className={`size-3.5 flex-shrink-0 ${
                            isSelected ? "text-neutral-400" : "text-neutral-400"
                          }`}
                        />
                      ) : (
                        <ArrowRight
                          className={`size-3.5 flex-shrink-0 ${
                            isSelected ? "text-neutral-300" : "text-neutral-400 opacity-0"
                          }`}
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2 border-t border-neutral-200 bg-[#EFECE7]/60 text-[11px] font-mono text-neutral-400">
              <span className="flex items-center gap-1.5">
                <Command className="size-3" /> Ctrl/⌘ + K anywhere
              </span>
              <span>↑↓ navigate · ↵ run</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
