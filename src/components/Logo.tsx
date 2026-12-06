import Link from "next/link";
import { Urdu } from "./ornaments";

/** Wordmark: "GupShup" with گپ شپ in Nastaliq, the way the word is actually written. */
export function Logo() {
  return (
    <Link href="/" className="group flex items-baseline gap-2" aria-label="GupShup home">
      <span className="font-display text-2xl font-semibold tracking-tight">
        Gup<span className="text-brand">Shup</span>
      </span>
      <Urdu className="hidden text-base text-accent sm:inline">گپ شپ</Urdu>
    </Link>
  );
}
