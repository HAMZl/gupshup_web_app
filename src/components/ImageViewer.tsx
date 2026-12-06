"use client";

import { useRef } from "react";
import { ExpandIcon, XIcon } from "./icons";

/**
 * A post image that opens full size in a native <dialog>.
 * The dialog traps focus, closes on Escape or a backdrop click, and returns focus to the opener.
 * It's driven directly through the DOM rather than React state, so a quick close-then-reopen
 * can't race the dialog's asynchronous "close" event.
 */
export function ImageViewer({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const show = () => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  };
  const hide = () => ref.current?.close();

  return (
    <>
      {/* The image stays in the accessibility tree (a button would hide its alt text);
          the corner button is the keyboard and screen-reader way in. */}
      <div className="group relative mt-3 inline-block max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onClick={show}
          className="block h-auto max-h-[32rem] max-w-full cursor-zoom-in rounded-xl border border-border"
        />
        <button
          type="button"
          onClick={show}
          aria-label={alt ? `View image full size: ${alt}` : "View image full size"}
          aria-haspopup="dialog"
          className="absolute bottom-2 right-2 rounded-full bg-black/60 p-1.5 text-white opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100"
        >
          <ExpandIcon width={16} height={16} />
        </button>
      </div>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && hide()}
        aria-label="Image viewer"
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/90 backdrop:backdrop-blur-sm"
      >
        <figure className="flex max-h-[100dvh] max-w-[100vw] flex-col items-center gap-3 p-4">
          <div className="flex w-full justify-end gap-2">
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Open original
            </a>
            <button
              type="button"
              onClick={hide}
              className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
              aria-label="Close image viewer"
              autoFocus
            >
              <XIcon />
            </button>
          </div>
          {/* Lazy: hidden dialogs don't download the full image until opened. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className="max-h-[calc(100dvh-7rem)] max-w-[calc(100vw-2rem)] object-contain"
          />
          {alt && <figcaption className="max-w-prose text-center text-sm text-white/80">{alt}</figcaption>}
        </figure>
      </dialog>
    </>
  );
}
