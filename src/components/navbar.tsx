"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { LogoMark } from "@/components/logo";

const NAV_LINKS = [
  { label: "Home",         href: "/"          },
  { label: "Projects",     href: "/#projects" },
  { label: "Certificates", href: "/#certs"    },
  { label: "Contact",      href: "/#contact"  },
];

const HOME_SECTIONS: Array<{ href: string; id: string }> = [
  { href: "/#contact",  id: "contact"  },
  { href: "/#certs",    id: "certs"    },
  { href: "/#projects", id: "projects" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>("/");
  const clickLockUntilRef = useRef<number>(0);

  useEffect(() => {
    // Sub-pages: reflect route directly (keep navbar visible immediately)
    if (pathname !== "/") {
      setScrolled(true);
      setActiveHref(pathname.startsWith("/projects") ? "/#projects" : "/");
      return;
    }

    // Initialize from URL hash if navigated directly (e.g. from /projects -> /#certs)
    const initialHash = window.location.hash;
    if (initialHash) {
      const matched = HOME_SECTIONS.find((s) => s.href === `/${initialHash}`);
      if (matched) setActiveHref(matched.href);
    }

    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.30);

      // Preserve clicked pill selection briefly while smooth-scrolling to target section
      if (Date.now() < clickLockUntilRef.current) return;

      const el = document.documentElement;
      const nearBottom = el.scrollHeight - el.clientHeight - window.scrollY < 140;
      if (nearBottom) {
        setActiveHref("/#contact");
        return;
      }

      const triggerY = window.innerHeight * 0.35;
      for (const sec of HOME_SECTIONS) {
        const node = document.getElementById(sec.id);
        if (node && node.getBoundingClientRect().top <= triggerY) {
          setActiveHref(sec.href);
          return;
        }
      }
      setActiveHref("/");
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  const isActive = (href: string) => activeHref === href;

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setActiveHref(href);
    setMenuOpen(false);

    if (pathname !== "/") return;

    e.preventDefault();
    clickLockUntilRef.current = Date.now() + 900;

    if (href === "/") {
      window.history.pushState(null, "", "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const id = href.replace("/#", "");
    const target = document.getElementById(id);
    if (target) {
      window.history.pushState(null, "", href);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <nav
        aria-label="Main navigation"
        className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 w-[90%] md:w-auto ${
          pathname !== "/" || scrolled
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-8 pointer-events-none"
        }`}
      >
        <div
          className="flex items-center justify-between md:justify-center rounded-full transition-all duration-300 bg-white/95 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-neutral-200 px-4 md:px-6 py-2"
        >
          {/* ── Logo — small screens only ── */}
          <Link href="/" aria-label="Home" className="md:hidden flex items-center gap-2 group">
            <span className="transition-transform duration-200 group-hover:scale-105">
              <LogoMark size={28} />
            </span>
          </Link>

          {/* ── Desktop nav links ── */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ label, href }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={(e) => handleNavClick(e, href)}
                  className={`relative px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors ${
                    active
                      ? "text-[#0a0a0a]"
                      : "text-neutral-500 hover:text-[#0a0a0a]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pill-indicator"
                      className="absolute inset-0 rounded-full bg-neutral-100"
                      style={{ zIndex: 0 }}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </Link>
              );
            })}
          </div>

          {/* ── Mobile hamburger ── */}
          <button
            className="md:hidden grid size-7 place-items-center rounded-full text-neutral-600"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <AnimatePresence mode="wait">
              {menuOpen ? (
                <motion.span
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <X className="size-4" />
                </motion.span>
              ) : (
                <motion.span
                  key="open"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <Menu className="size-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* ── Mobile dropdown ── */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="mt-2 rounded-2xl bg-white/95 backdrop-blur-md border border-neutral-200 shadow-lg overflow-hidden"
            >
              <div className="flex flex-col p-2 gap-0.5">
                {NAV_LINKS.map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={(e) => handleNavClick(e, href)}
                    className={`flex items-center px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive(href)
                        ? "bg-neutral-100 text-[#0a0a0a]"
                        : "text-neutral-600 hover:bg-neutral-50 hover:text-[#0a0a0a]"
                    }`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </>
  );
}
