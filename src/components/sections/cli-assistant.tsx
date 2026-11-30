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
  Solves DSA across 6 platforms (${STATS_FALLBACK.dsaTotalSolved}+ solved) and ships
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
  "Mayank's Portfolio AI Assistant  v1.0.0",
  "─────────────────────────────────────────────────",
  'Type "help" to see commands, tap a quick chip, or "ask <question>".',
];

const QUICK_CHIPS = [
  { label: "about",                    cmd: "about" },
  { label: "experience",               cmd: "experience" },
  { label: "projects",                 cmd: "projects" },
  { label: "skills",                   cmd: "skills" },
  { label: "ClinIQ architecture?",     cmd: "ask Explain ClinIQ's architecture and tech stack" },
  { label: "What is flight-shield?",   cmd: "ask What does flight-shield do?" },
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

/* ─── Prompt component ─── */
function Prompt() {
  return (
    <span className="flex-shrink-0 select-none text-[13px] sm:text-[14px] leading-relaxed">
      <span style={{ color: "#1eff00" }}>visitor</span>
      <span style={{ color: "#ffffff" }}>@</span>
      <span style={{ color: "#ffffff" }}>portfolio</span>
      <span style={{ color: "#5fd7ff" }}> Home </span>
      <span style={{ color: "#ffff00" }}>~</span>
      <span style={{ color: "#00d7af" }}> (main)</span>
      <span style={{ color: "#ffffff" }}>{" $"}</span>
    </span>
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
  }, [lines, loading, scrollToBottom]);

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

      if (lower === "clear") {
        setLines(WELCOME_LINES.map((l) => mkLine("info", l, lineIdRef.current++)));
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

  /* ─── Keyboard handler ─── */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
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
    input:   { color: "#ffffff" },
    output:  { color: "#ffffff" },
    error:   { color: "#ff5555" },
    success: { color: "#1eff00" },
    info:    { color: "#5fd7ff" },
    ai:      { color: "#ffffff" },
  };

  /* ─── Body height ─── */
  const bodyHeight = isFullScreen ? "calc(100dvh - 104px)" : "600px";

  return (
    <motion.div
      initial={isFullScreen ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={
        isFullScreen
          ? "fixed inset-0 z-[100] flex flex-col rounded-none antialiased"
          : "w-full rounded-xl overflow-hidden antialiased"
      }
      style={{
        fontFamily: "var(--font-mono, 'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace)",
        border: isFullScreen ? "none" : "1px solid #2a2a2a",
        boxShadow: isFullScreen
          ? "none"
          : "0 0 0 1px #1a1a1a, 0 30px 60px rgba(0,0,0,0.8), 0 0 40px rgba(0, 215, 175, 0.04)",
        WebkitFontSmoothing: "antialiased",
        MozOsxFontSmoothing: "grayscale",
      }}
      onClick={focusInput}
    >
      {/* ── Title Bar ── */}
      <div
        className="flex items-center justify-between px-4 py-3 select-none flex-shrink-0 gap-2"
        style={{ background: "#1e1e1e", borderBottom: "1px solid #333" }}
      >
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {isFullScreen ? (
            <button
              onClick={onExitFullScreen}
              className="w-3 h-3 rounded-full hover:opacity-70 transition-opacity"
              style={{ background: "#ff5f57" }}
              title="Close full-screen terminal"
              aria-label="Close terminal"
            />
          ) : (
            <span className="w-3 h-3 rounded-full" style={{ background: "#ff5f57" }} />
          )}
          <span className="w-3 h-3 rounded-full" style={{ background: "#ffbd2e" }} />
          <span className="w-3 h-3 rounded-full" style={{ background: "#28c840" }} />
        </div>

        {/* Center title */}
        <div className="flex flex-col items-center min-w-0 truncate">
          <span className="text-[11px] font-mono tracking-wide truncate" style={{ color: "#9e9e9e" }}>
            <span style={{ color: "#1eff00" }}>visitor</span>
            <span style={{ color: "#ffffff" }}>@portfolio</span>
            <span style={{ color: "#5fd7ff" }} className="hidden sm:inline"> Home </span>
            <span style={{ color: "#ffff00" }} className="hidden sm:inline">~/assistant</span>
            <span style={{ color: "#00d7af" }}> (main)</span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] font-mono hidden sm:inline" style={{ color: "#6b7280" }}>
            {isFullScreen ? "ESC or type 'exit'" : "bash — 120×40"}
          </span>
          {isFullScreen && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExitFullScreen?.();
              }}
              className="sm:hidden text-[11px] font-mono px-2 py-0.5 rounded border border-neutral-700 text-neutral-300"
            >
              exit
            </button>
          )}
        </div>
      </div>

      {/* ── Terminal Body ── */}
      <div
        ref={bodyRef}
        className="overflow-y-auto cursor-text flex-1 px-4 sm:px-7 py-4 sm:py-5"
        style={{
          height: bodyHeight,
          background: "#0c0c0c",
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 1px, rgba(0,0,0,0.03) 1px, rgba(0,0,0,0.03) 2px)",
        }}
      >
        <div className="space-y-0.5">
          {lines.map((line) => (
            <div key={line.id}>
              {/* Input line (with prompt) */}
              {line.type === "input" && (
                <div className="flex items-start gap-2 mt-3 flex-wrap sm:flex-nowrap">
                  <Prompt />
                  <span
                    className="text-[13px] sm:text-[14px] leading-relaxed break-all"
                    style={{ color: "#ffffff" }}
                  >
                    {line.content}
                  </span>
                </div>
              )}

              {/* Output / ai / info / error lines */}
              {line.type !== "input" && (
                <pre
                  className="text-[13px] sm:text-[14px] leading-relaxed whitespace-pre-wrap break-words"
                  style={{
                    ...lineStyle[line.type],
                    marginTop: line.type === "info" ? 0 : "4px",
                  }}
                >
                  {line.type === "ai" && (
                    <span style={{ color: "#00d7af" }}>assistant › </span>
                  )}
                  {renderContent(line.content)}
                </pre>
              )}
            </div>
          ))}

          {/* Loading indicator */}
          {loading && (
            <div className="flex items-center gap-2 mt-3">
              <span style={{ color: "#00d7af", fontSize: 14 }}>assistant</span>
              <span style={{ color: "#616161", fontSize: 14 }}>›</span>
              <LoadingDots />
            </div>
          )}
        </div>
      </div>

      {/* ── Quick Prompt Chips ── */}
      {typingDone && (
        <div
          className="flex items-center gap-1.5 px-4 sm:px-6 py-2 overflow-x-auto no-scrollbar flex-shrink-0"
          style={{ background: "#111111", borderTop: "1px solid #222222" }}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider flex-shrink-0 mr-1">
            Try:
          </span>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={loading}
              onClick={() => handleCommand(chip.cmd)}
              className="flex-shrink-0 rounded-md border border-neutral-800 bg-[#1a1a1a] px-2.5 py-1 text-[11px] font-mono text-neutral-300 hover:border-neutral-600 hover:text-white disabled:opacity-50 transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* ── Input Row ── */}
      <div
        className="flex items-center gap-2 px-4 sm:px-6 py-3 flex-shrink-0"
        style={{
          background: "#0c0c0c",
          borderTop: "1px solid #2a2a2a",
        }}
      >
        <Prompt />

        <div className="relative flex-1 min-w-0 flex items-center">
          {input === "" && (
            <div className="pointer-events-none flex items-center gap-2 text-[13px] sm:text-[14px] leading-none">
              {!loading && typingDone && (
                <span
                  className="inline-block flex-shrink-0"
                  style={{
                    width: 8,
                    height: 15,
                    background: "#1eff00",
                    animation: "termCaret 0.9s step-end infinite",
                    opacity: 0.85,
                  }}
                />
              )}
              <span style={{ color: "#6b7280" }}>
                {!typingDone ? "initializing..." : loading ? "" : "type a command..."}
              </span>
            </div>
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
              caretColor: "#1eff00",
            }}
          />
        </div>
      </div>

      {/* Keyframes */}
      <style>{`
        @keyframes termCaret {
          0%, 100% { opacity: 0.85; }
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
