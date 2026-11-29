"use client";

import { useState } from "react";

export function CardPhoto({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="flex h-full min-h-32 items-end bg-[#0c121c] p-2 text-[10px] font-semibold uppercase tracking-wider text-white/40">No photo</div>;
  return (
    // Jotform hosts these registration photos. They are not in the site image bucket.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="h-full min-h-32 w-full object-cover" onError={() => setFailed(true)} />
  );
}
