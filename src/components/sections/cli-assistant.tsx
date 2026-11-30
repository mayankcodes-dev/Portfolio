"use client";

import { useState, useRef, useEffect, useCallback, KeyboardEvent } from "react";
import { motion } from "framer-motion";

/* ─── Types ─── */
type LineType = "input" | "output" | "error" | "success" | "info" | "ai";

interface TerminalLine {
  id: number;
  type: LineType;
  content: string;
}

/* ─── Git Bash exact color palette ─── */
// user  → #1eff00 (bright green)
// @host → #ffffff (white)
// MINGW64 → #5fd7ff (bright cyan-blue)
// path  → #ffff00 (yellow, bold)
// (branch) → #00d7af (teal)
// $     → #ffffff (white)
// output → #d4d4d4 (light grey)
// error  → #ff5555 (red)
// ai reply → #e3b341 (amber)
// info   → #5fd7ff (cyan-blue)

/* ─── Built-in command responses ─── */
const HELP_TEXT = `
  COMMAND         DESCRIPTION
  ─────────────────────────────────────────────────
  help            show this help message
  about           who is Mayank?
  skills          list skills & expertise
  projects        featured projects
  contact         get in touch
  clear           clear the terminal
  exit            close full-screen terminal
  ask <msg>       ask the AI assistant anything

  EXAMPLES
  ─────────────────────────────────────────────────
  ask What tech stack does Mayank use?
  ask Tell me about the YOYO project
  ask Is Mayank available for freelance?`;

const ABOUT_TEXT = `
  Mayank Singh — Full-Stack Developer & AI Solutions Architect
  Location : Lucknow, India
  Email    : admin@mayankcodes.dev
  Focus    : Next.js · TypeScript · MERN Stack · Serverless & AI

  SDE Intern at Sagora Healthcare building a modular HIS from
  scratch. Builds fast, polished web & AI products — open to
  internships, full-time roles, and freelance work.`;

const SKILLS_TEXT = `
  CATEGORY        SKILLS
  ────────────────────────────────────────────────────
  Core          : React · Next.js · TypeScript · Node.js
                  Express.js · MongoDB · Tailwind CSS · DSA (510+)
  Backend       : REST APIs · GraphQL · Socket.IO · WebRTC
                  JWT · OAuth 2.0 · FastAPI · Prisma
  Databases     : MongoDB · PostgreSQL · MySQL · Supabase
                  Redis (Upstash) · Cloudinary · AWS S3 · ChromaDB
  DevOps/Cloud  : Git · GitHub · Docker · AWS · Oracle Cloud
                  Vercel · NGINX · PM2 · Jenkins · CI/CD
  Languages     : JavaScript(★★★★) TypeScript(★★★★)
                  Java(★★★★) Python(★★★) C(★★★) SQL(★★★)
  AI & Tools    : Groq LPU · Google Gemini · Hybrid RAG · OpenAI
                  LangChain · Three.js · Framer Motion · Postman

  → Run "ask <skill>" for deeper detail`;

const PROJECTS_TEXT = `
  PROJECT              STACK                          LIVE
  ──────────────────────────────────────────────────────────────────
  YoYo Rooms           React · AWS Lambda · Stripe    https://yoyo.mayankcodes.dev/
  ClinIQ               Next.js · Groq · Supabase      https://cliniq.mayankcodes.dev/
  flight-shield        TypeScript · Node.js · npm     https://www.npmjs.com/package/flight-shield
  SpotSync             TypeScript · Express · Redis   https://spotsync.mayankcodes.dev/
  Note Keeper          React · Express · Docker       https://note-keeper-2-yvyt.onrender.com/
  Portfolio Website    Next.js · TS · Framer · GSAP   https://mayankcodes.dev
  Reducate University  Next.js · Tailwind             https://college-landing-page-lemon.vercel.app/

  → Run "ask about <project>" for full details`;

const CONTACT_TEXT = `
  Email     : admin@mayankcodes.dev
  GitHub    : https://github.com/mayankcodes-dev
  LinkedIn  : https://www.linkedin.com/in/mayankcodes-dev
  WhatsApp  : https://wa.me/message/4BKKNWXBQUQ7G1
  Portfolio : https://mayankcodes.dev
  Resume    : https://drive.google.com/file/d/1HH8bHTrCKS_YGufdW8zs5rgTZcf6xIp8/view`;

const WELCOME_LINES = [
  "Mayank's Portfolio AI Assistant  v1.0.0",
  "─────────────────────────────────────────────────",
  'Type "help" to see commands, or "ask <question>" to chat with the AI.',
];

/* ─── Helpers ─── */
const mkLine = (type: LineType, content: string, id: number): TerminalLine => ({
  id,
  type,
  content,
});

/* ─── URL detection regex ─── */
const URL_REGEX = /https?:\/\/[^\s,)\]>"'`]+/g;

/* ─── Clickable terminal link (Ctrl+click to open) ─── */
function TerminalLink({ href }: { href: string }) {
  const [hovered, setHovered] = useState(false);
  const [ctrlHeld, setCtrlHeld] = useState(false);

  useEffect(() => {
    const sync = (e: globalThis.KeyboardEvent) => setCtrlHeld(e.ctrlKey || e.metaKey);
    window.addEventListener("keydown", sync);
    window.addEventListener("keyup", sync);
    return () => {
      window.removeEventListener("keydown", sync);
      window.removeEventListener("keyup", sync);
    };
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      window.open(href, "_blank", "noopener,noreferrer");
    }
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
            color: ctrlHeld ? "#1eff00" : "#9e9e9e",
            pointerEvents: "none",
            zIndex: 50,
            lineHeight: 1.4,
          }}
        >
          {ctrlHeld ? "↗ open link" : "Ctrl+click to open link"}
        </span>
      )}
      <span
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          color: hovered && ctrlHeld ? "#79c0ff" : "#58a6ff",
          textDecoration: hovered ? "underline" : "none",
          textDecorationColor: "#58a6ff",
          textUnderlineOffset: "3px",
          cursor: ctrlHeld ? "pointer" : "text",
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
    <span className="flex-shrink-0 select-none text-[14px] leading-relaxed">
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
}

/* ─── Component ─── */
export default function CliAssistant({ isFullScreen = false, onExitFullScreen }: CliAssistantProps) {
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
          await delay(li === 1 ? 5 : 16);
          setLines(prev => prev.map(l => l.id === id ? { ...l, content: line.slice(0, ci) } : l));
        }
        await delay(60);
      }
      if (!cancelled) {
        setTypingDone(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    };
    typeWelcome();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
      if (lower === "help")     { pushLines(mkLine("output", HELP_TEXT,     nextId())); return; }
      if (lower === "about")    { pushLines(mkLine("output", ABOUT_TEXT,    nextId())); return; }
      if (lower === "skills")   { pushLines(mkLine("output", SKILLS_TEXT,   nextId())); return; }
      if (lower === "projects") { pushLines(mkLine("output", PROJECTS_TEXT, nextId())); return; }
      if (lower === "contact")  { pushLines(mkLine("output", CONTACT_TEXT,  nextId())); return; }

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pushLines, nextId, onExitFullScreen]
  );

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
  const bodyHeight = isFullScreen ? "calc(100vh - 46px)" : "600px";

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
          className="flex items-center justify-between px-4 py-3 select-none flex-shrink-0"
          style={{ background: "#1e1e1e", borderBottom: "1px solid #333" }}
        >
          <div className="flex items-center gap-1.5">
            {/* Red dot — closes fullscreen when in fullscreen mode */}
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
          <div className="flex flex-col items-center">
            <span className="text-[11px] font-mono tracking-wide" style={{ color: "#9e9e9e" }}>
              <span style={{ color: "#1eff00" }}>visitor</span>
              <span style={{ color: "#ffffff" }}>@portfolio</span>
              <span style={{ color: "#5fd7ff" }}> Home </span>
              <span style={{ color: "#ffff00" }}>~/assistant</span>
              <span style={{ color: "#00d7af" }}> (main)</span>
            </span>
          </div>

          <span className="text-[11px] font-mono" style={{ color: "#4a4a4a" }}>
            {isFullScreen ? "ESC or type 'exit' to close" : "bash — 120×40"}
          </span>
        </div>

        {/* ── Terminal Body ── */}
        <div
          ref={bodyRef}
          className="overflow-y-auto cursor-text flex-1"
          style={{
            height: bodyHeight,
            background: "#0c0c0c",
            padding: "20px 28px 16px",
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 1px, rgba(0,0,0,0.03) 1px, rgba(0,0,0,0.03) 2px)",
          }}
        >
          <div className="space-y-0.5">
            {lines.map((line) => (
              <div key={line.id}>
                {/* Input line (with prompt) */}
                {line.type === "input" && (
                  <div className="flex items-start gap-2 mt-3">
                    <Prompt />
                    <span
                      className="text-[14px] leading-relaxed break-all"
                      style={{ color: "#ffffff" }}
                    >
                      {line.content}
                    </span>
                  </div>
                )}

                {/* Output / ai / info / error lines */}
                {line.type !== "input" && (
                  <pre
                    className="text-[14px] leading-relaxed whitespace-pre-wrap break-words"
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

        {/* ── Input Row ── */}
        <div
          className="flex items-center gap-2 px-6 py-3 flex-shrink-0"
          style={{
            background: "#0c0c0c",
            borderTop: "1px solid #2a2a2a",
          }}
        >
          <Prompt />

          <div className="relative flex-1 min-w-0 flex items-center">
            {input === "" && (
              <div className="pointer-events-none flex items-center gap-2 text-[14px] leading-none">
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
