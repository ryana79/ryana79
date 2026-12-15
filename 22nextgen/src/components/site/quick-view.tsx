"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, BadgeCheck, ScanEye, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatMeasurement } from "@/lib/format";
import { MediaImage } from "./media";
import { btnClass } from "./btn";

type Metric = { slug: string; name: string; unit: string; decimals: number; value: number };

export function QuickView({ name, href, photo, detail, metrics, rank }: {
  name: string; href: string; photo: string | null; detail: string; metrics: Metric[]; rank?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label={`Quick view for ${name}`} className="relative z-20 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-sky-200 transition-colors hover:bg-sky-300/10">
        <ScanEye className="size-4" aria-hidden />Quick view
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-sky-200/25 bg-[#071527] p-4 text-white shadow-2xl duration-200 sm:max-w-md sm:p-6">
        <div className="flex items-center justify-between">
          <span className="kicker text-sky-300">22 Next Gen</span>
          <DialogClose aria-label="Close preview" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></DialogClose>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative w-[32%] shrink-0 overflow-hidden rounded-xl aspect-[4/5]">
            <MediaImage path={photo} alt="" sizes="140px" className="object-top" />
          </div>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            {rank && <span className="text-sm font-bold text-sky-300">{rank}</span>}
            <DialogTitle className="font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">{name}</DialogTitle>
            <p className="mt-2 text-sm text-slate-300">{detail}</p>
          </div>
        </div>
        {metrics.length ? (
          <div>
            <p className="mb-3 flex items-center gap-2 font-semibold"><BadgeCheck className="size-5 text-sky-300" />Verified personal bests</p>
            <dl className="best-marks grid grid-cols-2 gap-2">
              {metrics.map(m => (
                <div key={m.slug} className="rounded-xl border border-sky-200/15 bg-sky-300/5 p-3">
                  <dt className="text-xs text-sky-200">{m.name}</dt>
                  <dd className="font-display text-3xl font-bold">{formatMeasurement(m.value, m.unit, m.decimals)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : <p className="text-slate-300">No verified standard results yet.</p>}
        <Link href={href} onNavigate={() => setOpen(false)} className={btnClass({ className: "h-12" })}>View full profile <ArrowUpRight className="size-4" /></Link>
      </DialogContent>
    </Dialog>
  );
}
