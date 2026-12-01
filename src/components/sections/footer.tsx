"use client";

import { forwardRef } from "react";

export const Footer = forwardRef<HTMLElement, {}>(function Footer(_, ref) {
  return (
    <footer id="site-footer" ref={ref} className="w-full overflow-x-clip bg-black">

      {/* ── Giant brand name ── */}
      <div
        className="overflow-x-clip select-none w-full flex justify-center px-4 md:px-6"
        style={{
          paddingTop: "clamp(3.5rem, 15vw, 18rem)",
          paddingBottom: "clamp(1.5rem, 3.5vw, 3.5rem)",
        }}
      >
        <h2
          className="footer-brand-name inline-block whitespace-nowrap font-black uppercase text-white leading-[0.92] text-center select-none cursor-default"
          style={{ fontSize: "clamp(4.75rem, 21.37vw, 26.6rem)" }}
          aria-hidden
        >
          MAYANK
        </h2>
      </div>


    </footer>
  );
});
