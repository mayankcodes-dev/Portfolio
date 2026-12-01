"use client";

import { motion, type Variants } from "framer-motion";
import { Award } from "lucide-react";
import type { Certificate } from "@/data/certificates";

interface CertificateCardProps {
  cert: Certificate;
  variants?: Variants;
  compactTitle?: boolean;
}

export default function CertificateCard({
  cert,
  variants,
  compactTitle = false,
}: CertificateCardProps) {
  return (
    <motion.a
      href={cert.credentialUrl ?? "#"}
      target={cert.credentialUrl ? "_blank" : undefined}
      rel={cert.credentialUrl ? "noopener noreferrer" : undefined}
      variants={variants}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: "spring", stiffness: 460, damping: 26 }}
      className="card-eng group flex items-start gap-4 p-5 transition-shadow hover:shadow-md hover:border-neutral-300"
    >
      <div className="grid size-10 flex-shrink-0 place-items-center rounded-lg bg-white border border-neutral-200 overflow-hidden">
        {cert.issuerLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cert.issuerLogo}
            alt={cert.issuer}
            className="size-6 object-contain"
          />
        ) : (
          <Award className="size-4 text-neutral-600" />
        )}
      </div>
      <div className="min-w-0">
        <p
          className={`font-semibold text-[#0a0a0a] text-sm leading-snug group-hover:underline underline-offset-2 ${
            compactTitle ? "truncate" : "line-clamp-2"
          }`}
        >
          {cert.title}
        </p>
        <p className="mt-1 text-xs text-neutral-500 font-mono">
          {cert.issuer} &middot; {cert.date}
        </p>
      </div>
    </motion.a>
  );
}
