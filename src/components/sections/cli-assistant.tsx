"use client";

import { useState, useRef, useEffect, useCallback, KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { EXPERIENCES, PROFILE, STATS_FALLBACK } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";

/* ─── Types ─── */
type LineType = "input" | "output" | "error" | "success" | "info" | "ai";

interface TerminalLine {
  id: number;
  type: LineType;
  content: string;
}

/* ─── Built-in command responses (derived from single-source data modules) ─── */
const HELP_TEXT = `
  COMMAND         DESCRIPTION
  ─────────────────────────────────────────────────
  help            show this help message
  about           who is Mayank?
  skills          list skills & expertise
  projects        featured projects
  experience      work history & internships
  contact         get in touch
  clear           clear the terminal
  exit            close full-screen terminal
  ask <msg>       ask the AI assistant anything

  EXAMPLES
  ─────────────────────────────────────────────────
  ask What tech stack does Mayank use?
  ask Tell me about ClinIQ or flight-shield
  ask Is Mayank available for freelance?`;

const ABOUT_TEXT = `
  ${PROFILE.name} — ${PROFILE.role}
  Location : ${PROFILE.shortLocation}
  Email    : ${PROFILE.email}
  Focus    : Next.js · TypeScript · MERN Stack · Serverless & AI

  ${EXPERIENCES[0].role} at ${EXPERIENCES[0].company} (${EXPERIENCES[0].period}).
  Solves problems across 6+ platforms (${STATS_FALLBACK.dsaTotalSolved}+ solved) and ships
  production web & AI systems — open to full-time, internships & freelance.`;

const EXPERIENCE_TEXT = EXPERIENCES.map(
  (e) => `\n  ${e.role} @ ${e.company} (${e.period})\n  ${e.summary}`
).join("\n");

const SKILLS_TEXT = [
  "",
  "  CATEGORY        SKILLS",
  "  ────────────────────────────────────────────────────",
  ...skillCategories.map((cat) => {
    const label = cat.category.padEnd(14, " ");
    const names = cat.skills.slice(0, 6).map((s) => s.name).join(" · ");
    return `  ${label}: ${names}`;
  }),
  "",
  '  → Run "ask <skill>" for proficiency details',
].join("\n");

const pinnedForCli = projects.filter((p) => p.isPinned);
const PROJECTS_TEXT = [
  "",
  "  PROJECT              STACK                          LIVE",
  "  ──────────────────────────────────────────────────────────────────",
  ...pinnedForCli.map((p) => {
    const name = p.title.replace(" — Landing Page", "").slice(0, 19).padEnd(20, " ");
    const stack = p.technologies.slice(0, 3).join(" · ").slice(0, 29).padEnd(30, " ");
    return `  ${name} ${stack} ${p.link ?? p.github ?? ""}`;
  }),
  "",
  '  → Run "ask about <project>" for full details',
].join("\n");

const CONTACT_TEXT = `
  Email     : ${PROFILE.email}
  GitHub    : ${PROFILE.links.github}
  LinkedIn  : ${PROFILE.links.linkedin}
  WhatsApp  : ${PROFILE.links.whatsapp}
  Portfolio : ${PROFILE.links.portfolio}
  Resume    : ${PROFILE.links.resume}`;

const WELCOME_LINES = [
  "Portfolio Interactive Shell v1.0.0 — type 'help' or 'ask <question>'",
  "Use Tab to complete, ↑/↓ for history, 'clear' to clear screen, 'exit' to close.",
];

const SHELL_COMMANDS = [
  "help",
  "about",
  "skills",
  "projects",
  "experience",
  "contact",
  "clear",
  "exit",
  "ask ",
] as const;

/* ─── Helpers ─── */
const mkLine = (type: LineType, content: string, id: number): TerminalLine => ({
  id,
  type,
  content,
});

/* ─── URL detection regex ─── */
const URL_REGEX = /https?:\/\/[^\s,)\]>"'`]+/g;

/* ─── Clickable/tappable terminal link (works on click, tap & Ctrl+click) ─── */
function TerminalLink({ href }: { href: string }) {
  const [hovered, setHovered] = useState(false);

  const openLink = (e: React.MouseEvent | React.KeyboardEvent) => {
    // Allow drag-to-select text without accidentally navigating
    if (typeof window !== "undefined" && window.getSelection()?.toString()) return;
    e.preventDefault();
    e.stopPropagation();
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      {hovered && (
        <span
          style={{
            position: "absolute",
            bottom: "calc(100% + 5px)",
            left: 0,
            whiteSpace: "nowrap",
            background: "#1e1e1e",
            border: "1px solid #3a3a3a",
            borderRadius: 4,
            padding: "3px 8px",
            fontSize: 11,
            fontFamily: "inherit",
            color: "#1eff00",
            pointerEvents: "none",
            zIndex: 50,
            lineHeight: 1.4,
          }}
        >
          ↗ open link
        </span>
      )}
      <span
        role="link"
        tabIndex={0}
        onClick={openLink}
        onKeyDown={(e) => e.key === "Enter" && openLink(e)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          color: hovered ? "#79c0ff" : "#58a6ff",
          textDecoration: hovered ? "underline" : "none",
          textDecorationColor: "#58a6ff",
          textUnderlineOffset: "3px",
          cursor: "pointer",
          transition: "color 0.1s ease",
        }}
      >
        {href}
      </span>
    </span>
  );
}

function renderContent(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  URL_REGEX.lastIndex = 0;

  while ((match = URL_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(<TerminalLink key={match.index} href={match[0]} />);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}

/* ─── Prompt component (matches real MINGW64 / Git Bash terminal prompt) ─── */
function PromptPrefix() {
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 text-[12.5px] sm:text-[13.5px] leading-tight select-none">
      <span style={{ color: "#39d353" }}>visitor@portfolio</span>
      <span style={{ color: "#bc3fbc" }}>MINGW64</span>
      <span style={{ color: "#e3b341" }}>~/assistant</span>
      <span style={{ color: "#58a6ff" }}>(main)</span>
    </div>
  );
}

/* ─── Props ─── */
interface CliAssistantProps {
  isFullScreen?: boolean;
  onExitFullScreen?: () => void;
  initialCommand?: string | null;
  onInitialCommandConsumed?: () => void;
}

/* ─── Component ─── */
export default function CliAssistant({
  isFullScreen = false,
  onExitFullScreen,
  initialCommand = null,
  onInitialCommandConsumed,
}: CliAssistantProps) {
  const lineIdRef = useRef(0);
  const nextId = useCallback(() => lineIdRef.current++, []);

  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [typingDone, setTypingDone] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef  = useRef<HTMLDivElement>(null);
  const exitTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  /* ─── Lock body scroll in fullscreen ─── */
  useEffect(() => {
    if (isFullScreen) {
      document.body.style.overflow = "hidden";
      focusTimerRef.current = setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isFullScreen]);

  /* ─── ESC key exits fullscreen ─── */
  useEffect(() => {
    if (!isFullScreen) return;
    const onEsc = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onExitFullScreen?.();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isFullScreen, onExitFullScreen]);

  /* ─── Typing animation for welcome lines ─── */
  useEffect(() => {
    let cancelled = false;
    const delay = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
    const typeWelcome = async () => {
      for (let li = 0; li < WELCOME_LINES.length; li++) {
        const line = WELCOME_LINES[li];
        const id = lineIdRef.current++;
        if (cancelled) return;
        setLines(prev => [...prev, mkLine("info", "", id)]);
        for (let ci = 0; ci <= line.length; ci++) {
          if (cancelled) return;
          await delay(li === 1 ? 5 : 14);
          setLines(prev => prev.map(l => l.id === id ? { ...l, content: line.slice(0, ci) } : l));
        }
        await delay(50);
      }
      if (!cancelled) {
        setTypingDone(true);
        focusTimerRef.current = setTimeout(() => inputRef.current?.focus(), 50);
      }
    };
    typeWelcome();
    return () => { cancelled = true; };
  }, []);

  /* ─── Scroll terminal body to bottom ─── */
  const scrollToBottom = useCallback(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [lines, loading, typingDone, scrollToBottom]);

  useEffect(() => {
    if (!loading && typingDone) {
      inputRef.current?.focus();
    }
  }, [loading, typingDone]);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const pushLines = useCallback((...newLines: TerminalLine[]) => {
    setLines((prev) => [...prev, ...newLines]);
  }, []);

  /* ─── Command processor ─── */
  const handleCommand = useCallback(
    async (raw: string) => {
      const cmd = raw.trim();
      if (!cmd) return;

      pushLines(mkLine("input", cmd, nextId()));
      setHistory((prev) => [cmd, ...prev.slice(0, 49)]);
      setHistoryIdx(-1);
      setInput("");

      const lower = cmd.toLowerCase();

      // exit / exist / quit / close — exit fullscreen
      if (lower === "exit" || lower === "exist" || lower === "quit" || lower === "close") {
        pushLines(mkLine("info", "Closing terminal session… Returning to portfolio.", nextId()));
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(() => onExitFullScreen?.(), 400);
        return;
      }

      if (lower === "clear" || lower === "cls") {
        setLines([]);
        return;
      }
      if (lower === "help")       { pushLines(mkLine("output", HELP_TEXT,       nextId())); return; }
      if (lower === "about")      { pushLines(mkLine("output", ABOUT_TEXT,      nextId())); return; }
      if (lower === "experience") { pushLines(mkLine("output", EXPERIENCE_TEXT, nextId())); return; }
      if (lower === "skills")     { pushLines(mkLine("output", SKILLS_TEXT,     nextId())); return; }
      if (lower === "projects")   { pushLines(mkLine("output", PROJECTS_TEXT,   nextId())); return; }
      if (lower === "contact")    { pushLines(mkLine("output", CONTACT_TEXT,    nextId())); return; }

      if (lower.startsWith("ask ") || lower === "ask") {
        const query = cmd.slice(4).trim();
        if (!query) {
          pushLines(mkLine("error", "Usage: ask <question>  e.g.  ask What projects has Mayank built?", nextId()));
          return;
        }
        setLoading(true);
        try {
          const res  = await fetch("/api/assistant", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ query }),
          });
          const data = await res.json().catch(() => ({} as { error?: string; response?: string }));
          if (!res.ok) {
            pushLines(mkLine("error", data.error ?? `Request failed (HTTP ${res.status}).`, nextId()));
          } else {
            pushLines(mkLine("ai", data.response ?? "No response received.", nextId()));
          }
        } catch {
          pushLines(mkLine("error", "Network error. Please check your connection.", nextId()));
        } finally {
          setLoading(false);
        }
        return;
      }

      pushLines(mkLine("error", `bash: ${cmd}: command not found`, nextId()));
    },
    [pushLines, nextId, onExitFullScreen]
  );

  /* ─── Auto-run initial command dispatched from Command Palette ─── */
  useEffect(() => {
    if (typingDone && initialCommand && !loading) {
      const cmd = initialCommand;
      onInitialCommandConsumed?.();
      handleCommand(cmd);
    }
  }, [typingDone, initialCommand, loading, onInitialCommandConsumed, handleCommand]);

  /* ─── Keyboard handler (Enter submit, Tab autocomplete, Up/Down history) ─── */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const trimmed = input.trimStart().toLowerCase();
        if (!trimmed) return;
        const matches = SHELL_COMMANDS.filter((c) => c.startsWith(trimmed));
        if (matches.length === 1) {
          setInput(matches[0]);
        }
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (!loading) handleCommand(input);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        const next = Math.min(historyIdx + 1, history.length - 1);
        setHistoryIdx(next);
        setInput(history[next] ?? "");
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = Math.max(historyIdx - 1, -1);
        setHistoryIdx(next);
        setInput(next === -1 ? "" : (history[next] ?? ""));
        return;
      }
    },
    [input, loading, history, historyIdx, handleCommand]
  );

  /* ─── Output line colors ─── */
  const lineStyle: Record<LineType, React.CSSProperties> = {
    input:   { color: "#f5f5f5" },
    output:  { color: "#e5e5e5" },
    error:   { color: "#ff5555" },
    success: { color: "#39d353" },
    info:    { color: "#9ca3af" },
    ai:      { color: "#e5e5e5" },
  };

  /* ─── Body height ─── */
  const bodyHeight = isFullScreen ? "calc(100dvh - 42px)" : "600px";

  return (
    <motion.div
      initial={isFullScreen ? { opacity: 0 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={
        isFullScreen
          ? "fixed inset-0 z-[100] flex flex-col rounded-none antialiased bg-[#0c0c0c]"
          : "w-full rounded-lg overflow-hidden antialiased bg-[#0c0c0c]"
      }
      style={{
        fontFamily: "var(--font-mono, 'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace)",
        border: isFullScreen ? "none" : "1px solid #2e2e2e",
        boxShadow: isFullScreen
          ? "none"
          : "0 20px 50px -12px rgba(0, 0, 0, 0.6)",
        WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
      }}
      onClick={focusInput}
    >
      {/* ── Native Terminal Title Bar ── */}
      <div
        className="flex items-center justify-between px-4 py-2.5 select-none flex-shrink-0 gap-2"
        style={{ background: "#232323", borderBottom: "1px solid #323232" }}
      >
        <div className="flex items-center gap-2 flex-shrink-0">
          {isFullScreen ? (
            <button
              onClick={onExitFullScreen}
              className="w-3 h-3 rounded-full hover:opacity-80 transition-opacity"
              style={{ background: "#ff5f57" }}
              title="Close terminal (ESC)"
              aria-label="Close terminal"
            />
          ) : (
            <span className="w-3 h-3 rounded-full" style={{ background: "#ff5f57" }} />
          )}
          <span className="w-3 h-3 rounded-full" style={{ background: "#ffbd2e" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#28c840" }} />
        </div>

        {/* Center terminal window title */}
        <div className="flex-1 text-center min-w-0 truncate">
          <span className="text-xs font-mono tracking-wide text-neutral-300">
            MINGW64:/portfolio/assistant
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 w-16 justify-end">
          {isFullScreen && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExitFullScreen?.();
              }}
              className="text-[11px] font-mono text-neutral-400 hover:text-white transition-colors"
            >
              [esc]
            </button>
          )}
        </div>
      </div>

      {/* ── Terminal Scrollback + Inline Prompt (unified buffer, no separate chat box) ── */}
      <div
        ref={bodyRef}
        className="overflow-y-auto cursor-text flex-1 px-4 sm:px-6 py-4 sm:py-5"
        style={{
          height: bodyHeight,
          background: "#0c0c0c",
          scrollbarColor: "#2a2a2a #0c0c0c",
          scrollbarWidth: "thin",
        }}
      >
        <div className="space-y-1.5">
          {lines.map((line) => (
            <div key={line.id}>
              {/* Executed command line with prompt */}
              {line.type === "input" && (
                <div className="mt-3 space-y-1">
                  <PromptPrefix />
                  <div className="flex items-start gap-2 text-[13px] sm:text-[14px] leading-relaxed">
                    <span className="text-neutral-200 select-none">$</span>
                    <span className="break-all" style={{ color: "#ffffff" }}>
                      {line.content}
                    </span>
                  </div>
                </div>
              )}

              {/* Command output / info / error */}
              {line.type !== "input" && (
                <pre
                  className="text-[13px] sm:text-[14px] leading-relaxed whitespace-pre-wrap break-words"
                  style={{
                    ...lineStyle[line.type],
                    marginTop: line.type === "info" ? 0 : "4px",
                  }}
                >
                  {line.type === "ai" && (
                    <span style={{ color: "#39d353" }}>› </span>
                  )}
                  {renderContent(line.content)}
                </pre>
              )}
            </div>
          ))}

          {/* Pending execution dots */}
          {loading && (
            <div className="flex items-center gap-2 mt-2">
              <span style={{ color: "#39d353", fontSize: 14 }}>›</span>
              <LoadingDots />
            </div>
          )}

          {/* Live interactive shell prompt directly inside the terminal buffer */}
          {!loading && typingDone && (
            <div className={lines.length > 0 ? "mt-4 space-y-1" : "space-y-1"}>
              <PromptPrefix />
              <div className="flex items-center gap-2 text-[13px] sm:text-[14px] leading-relaxed">
                <span className="text-neutral-200 select-none">$</span>
                <div className="relative flex-1 min-w-0 flex items-center">
                  {input === "" && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none inline-block flex-shrink-0"
                      style={{
                        width: 8,
                        height: 16,
                        background: "#e5e5e5",
                        animation: "termCaret 0.9s step-end infinite",
                      }}
                    />
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={loading || !typingDone}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label="Terminal command input"
                    className={`bg-transparent outline-none min-w-0 w-full ${
                      input === "" ? "absolute inset-0 opacity-0" : ""
                    }`}
                    style={{
                      color: "#ffffff",
                      fontSize: 14,
                      caretColor: "#e5e5e5",
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes termCaret {
          0%, 100% { opacity: 0.9; }
          50%       { opacity: 0; }
        }
      `}</style>
    </motion.div>
  );
}

/* ─── Animated loading dots ─── */
function LoadingDots() {
  const [dots, setDots] = useState(".");
  useEffect(() => {
    const t = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "." : d + "."));
    }, 380);
    return () => clearInterval(t);
  }, []);
  return <span style={{ color: "#e3b341", fontSize: 14 }}>{dots}</span>;
}
