"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ALBUM_URL, PAGE_SIZE, albumPhoto, eventPhotos } from "@/lib/events/turkey-bowl-gallery";
import type { EventRow } from "@/lib/types";

const control = "grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/5 transition hover:bg-white/15 disabled:opacity-30";
type Photo = ReturnType<typeof albumPhoto>;

function PhotoImage({ photo, large = false }: { photo: Photo; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [noPreview, setNoPreview] = useState(false);
  if (noPreview) return <span className="absolute inset-0 grid place-items-center p-3 text-center text-sm text-slate-300">Photo unavailable</span>;
  return (
    <Image src={large && !failed ? photo.full : photo.preview} alt={photo.alt} fill unoptimized
      loading={large ? "eager" : "lazy"} referrerPolicy="no-referrer" draggable={false}
      onError={() => large && !failed && photo.full !== photo.preview ? setFailed(true) : setNoPreview(true)}
      className={large ? "object-contain" : "object-cover object-[50%_32%] motion-safe:transition-transform motion-safe:group-hover:scale-105"} />
  );
}

export function TurkeyBowlGallery({ album, existing }: { album: string[][]; existing: EventRow["gallery"] }) {
  const [highlights, setHighlights] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const saved = eventPhotos(existing);
  const count = highlights ? saved.length : album.length;
  const pages = Math.ceil(count / PAGE_SIZE);
  const start = page * PAGE_SIZE;
  const photo = (i: number) => highlights ? saved[i] : albumPhoto(album[i], i);

  function goTo(next: number) {
    setPage(next);
    section.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function move(delta: number) {
    setSelected(i => i === null ? null : (i + delta + count) % count);
  }
  function close() {
    if (selected === null) return;
    setPage(Math.floor(selected / PAGE_SIZE));
    setSelected(null);
    const index = selected;
    requestAnimationFrame(() => {
      const tile = section.current?.querySelector<HTMLButtonElement>(`[data-photo="${index}"]`);
      tile?.focus({ preventScroll: true });
      tile?.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
  }

  const pager = (
    <div className="flex items-center justify-between gap-3">
      <button className={control} disabled={page === 0} aria-label="Previous photo page" onClick={() => goTo(page - 1)}><ChevronLeft /></button>
      <select aria-label="Photo page" className="field max-w-44 tabular-nums" value={page} onChange={e => goTo(Number(e.target.value))}>
        {Array.from({ length: pages }, (_, i) => <option key={i} value={i}>Page {i + 1} of {pages}</option>)}
      </select>
      <button className={control} disabled={page === pages - 1} aria-label="Next photo page" onClick={() => goTo(page + 1)}><ChevronRight /></button>
    </div>
  );

  return (
    <section ref={section} id="photos" aria-labelledby="gallery" className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="gallery" className="display-xl text-4xl italic sm:text-5xl">Turkey Bowl photos</h2>
        <a href={ALBUM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-sky-200 hover:underline">
          Open Adobe album <ArrowUpRight className="size-4" />
        </a>
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[false, true].map(old => old && !saved.length ? null : (
            <button key={String(old)} aria-pressed={highlights === old} onClick={() => { setHighlights(old); setPage(0); }}
              className="min-h-11 rounded-lg border border-white/15 px-3 text-sm font-semibold text-slate-200 transition-colors aria-pressed:border-blue-500 aria-pressed:bg-blue-600 aria-pressed:text-white">
              {old ? `Highlights (${saved.length})` : `Alex Levit (${album.length})`}
            </button>
          ))}
        </div>
        {pages > 1 && pager}
      </div>
      <p className="sr-only" aria-live="polite">Showing photos {start + 1} to {Math.min(start + PAGE_SIZE, count)} of {count}</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: Math.min(PAGE_SIZE, count - start) }, (_, offset) => {
          const i = start + offset;
          const item = photo(i);
          return (
            <li key={item.preview}>
              <button aria-label={`Open photo ${i + 1} of ${count}`} data-photo={i} onClick={() => setSelected(i)}
                className="group relative block aspect-[4/5] w-full scroll-mt-24 overflow-hidden rounded-xl bg-[#101c2e] hover:ring-2 hover:ring-sky-400">
                <PhotoImage photo={item} />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-linear-to-t from-black/80 to-transparent p-3 pt-8 text-xs font-semibold tabular-nums">
                  {i + 1}<Expand className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {pages > 1 && <div className="mx-auto mt-6 max-w-sm">{pager}</div>}
      <Dialog open={selected !== null} onOpenChange={open => { if (!open) close(); }}>
        <DialogContent showCloseButton={false} finalFocus={false}
          className="h-dvh max-h-dvh w-screen max-w-none grid-rows-[auto_1fr_auto] gap-2 rounded-none bg-[#030b18] px-3 pt-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] text-white sm:max-w-none sm:px-6"
          onKeyDown={e => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              move(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}>
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="font-display text-xl font-bold uppercase tracking-wide">Turkey Bowl · {highlights ? "Highlights" : "Alex Levit"}</DialogTitle>
            <DialogClose className={control} aria-label="Close photo"><X /></DialogClose>
          </div>
          <div className="relative min-h-0 touch-pan-y"
            onTouchStart={e => { swipe.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }}
            onTouchEnd={e => {
              if (!swipe.current) return;
              const dx = e.changedTouches[0].clientX - swipe.current.x;
              const dy = e.changedTouches[0].clientY - swipe.current.y;
              swipe.current = null;
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
            }}>
            {selected !== null && <PhotoImage key={selected} photo={photo(selected)} large />}
          </div>
          <div className="mx-auto flex w-full max-w-sm items-center justify-between gap-4">
            <button className={control} aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>
            <span aria-live="polite" className="font-semibold tabular-nums">{(selected ?? 0) + 1} / {count}</span>
            <button className={control} aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
