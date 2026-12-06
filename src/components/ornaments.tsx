import type { ReactNode } from "react";

/**
 * Decorative motifs drawn from Pakistani/Mughal architecture:
 * jaali (carved lattice screens), the mehrab (pointed arch) and the
 * eight-point star found in tilework. All are aria-hidden decoration.
 */

/** One 32×32 jaali tile: an eight-point star whose points interlock with its neighbours. */
export const JAALI_TILE =
  "M9 9h14v14H9zM16 6l10 10-10 10L6 16zM16 0v6M32 16h-6M16 32v-6M0 16h6M0 0l9 9M32 0l-9 9M32 32l-9-9M0 32l9-9";

/** Pointed (ogee) arch in a 96×112 box; reused for clip paths and outlines. */
export const ARCH_PATH = "M0 112V50C0 24 30 9 48 0c18 9 48 24 48 50v62Z";

/** Small eight-point star (two overlapping squares). */
export function Star({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="5" y="5" width="14" height="14" fill="currentColor" />
      <rect x="5" y="5" width="14" height="14" fill="currentColor" transform="rotate(45 12 12)" />
      <circle cx="12" cy="12" r="2.6" fill="var(--surface)" />
    </svg>
  );
}

/** Hairline divider with a star in the middle. */
export function OrnamentDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-accent ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-accent/50" />
      <Star className="h-3.5 w-3.5" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-accent/50" />
    </div>
  );
}

/** Urdu text with the right script, direction and line height. */
export function Urdu({
  children,
  className = "",
  as: Tag = "span",
}: {
  children: ReactNode;
  className?: string;
  as?: "span" | "p" | "h1" | "h2";
}) {
  return (
    <Tag lang="ur" dir="rtl" className={`font-urdu leading-[2.1] ${className}`}>
      {children}
    </Tag>
  );
}

/** Large mehrab with a jaali fill, framing its children (used on the landing page). */
export function ArchFrame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="-2 -2 100 116" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="arch-jaali" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d={JAALI_TILE} transform="scale(0.5)" fill="none" stroke="var(--brand)" strokeWidth="0.9" />
          </pattern>
        </defs>
        <path d={ARCH_PATH} fill="var(--surface)" />
        <path d={ARCH_PATH} fill="url(#arch-jaali)" opacity="0.13" />
        <path d={ARCH_PATH} fill="none" stroke="var(--accent)" strokeWidth="0.8" />
        <path
          d="M8 112V52C8 31 32 17 48 9c16 8 40 22 40 43v60"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="0.35"
          opacity="0.7"
        />
      </svg>
      <div className="relative flex h-full flex-col items-center justify-center px-2 pt-12">{children}</div>
    </div>
  );
}
