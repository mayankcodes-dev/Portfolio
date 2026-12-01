"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function ScrollProgress() {
  const [progress, setProgress]     = useState(0);
  const [showTop, setShowTop]       = useState(false);
  const [inFooter, setInFooter]     = useState(false);

  useEffect(() => {
    const supportsScrollTimeline =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline", "scroll()");

    const update = () => {
      const el           = document.documentElement;
      const scrollTop    = el.scrollTop || document.body.scrollTop;
      const scrollHeight = el.scrollHeight - el.clientHeight;
      const ratio        = scrollHeight > 0 ? scrollTop / scrollHeight : 0;

      setProgress(ratio * 100);
      setShowTop(scrollTop > 300);

      // Sync scrollbar dark/light strictly with footer-shrink animation [0.85 -> 1.0]:
      // - Turns black right when footer animation starts (ratio >= 0.85)
      // - Turns white on reverse scroll only after footer animation completely ends (ratio < 0.848)
      setInFooter((prev) => {
        if (scrollHeight <= 0) return false;
        if (supportsScrollTimeline) {
          return prev ? ratio >= 0.848 : ratio >= 0.85;
        }
        const footer = document.getElementById("site-footer");
        if (!footer) return false;
        const rect = footer.getBoundingClientRect();
        return rect.top < window.innerHeight;
      });
    };

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Inject scrollbar theme class onto <html>
  useEffect(() => {
    const html = document.documentElement;
    if (inFooter) {
      html.classList.add("scrollbar-dark");
      html.classList.remove("scrollbar-light");
    } else {
      html.classList.add("scrollbar-light");
      html.classList.remove("scrollbar-dark");
    }
    return () => {
      html.classList.remove("scrollbar-dark", "scrollbar-light");
    };
  }, [inFooter]);

  return (
    <>
      {/* ── Scroll progress bar ── */}
      <div
        className="fixed top-0 left-0 right-0 z-[9999] h-[2px] bg-transparent pointer-events-none"
        aria-hidden
      >
        <div
          className="h-full bg-[#0a0a0a] origin-left"
          style={{ transform: `scaleX(${progress / 100})`, transformOrigin: "left" }}
        />
      </div>

      {/* ── Scroll-to-top button ── */}
      <AnimatePresence>
        {showTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 8 }}
            whileHover={{ scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 460, damping: 26 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed bottom-6 left-6 z-30 grid size-10 place-items-center rounded-full bg-[#0a0a0a] text-white shadow-lg hover:bg-neutral-800 transition-colors"
            aria-label="Scroll to top"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="size-4">
              <path d="M18 15l-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
