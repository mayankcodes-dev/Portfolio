"use client";

import { type ReactNode } from "react";

interface Props {
  children: ReactNode;
  footer: ReactNode;
  className?: string;
}

/**
 * Wraps <main> content + <Footer> on sub-pages.
 * The white content wrapper scales 1→0.82 and gets rounded bottom corners
 * as the footer scrolls into view — using CSS scroll-driven animation
 * instead of GSAP scrub for zero jank and native GPU compositing.
 */
export default function FooterScrollWrapper({ children, footer, className = "" }: Props) {
  return (
    <div className="w-full bg-black overflow-x-clip">
      {/* White content — scales via CSS scroll-driven animation */}
      <div
        className={`relative w-full bg-[#F5F3F0] text-[#0a0a0a] overflow-clip footer-scale-wrapper ${className}`}
        style={{ transformOrigin: "bottom center" }}
      >
        {children}
      </div>

      {/* Footer sits outside the scaling wrapper */}
      <div className="footer-trigger">
        {footer}
      </div>
    </div>
  );
}
