"use client";

import React from "react";
import { motion } from "framer-motion";

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-48px" }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function DropMarquee({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="relative w-full overflow-hidden bg-primary text-background border-y border-primary py-3 select-none">
      <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
        {repeated.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-8 text-xs font-medium uppercase tracking-[0.18em]"
          >
            <span>{item}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-accent inline-block" />
          </span>
        ))}
      </div>
    </div>
  );
}
