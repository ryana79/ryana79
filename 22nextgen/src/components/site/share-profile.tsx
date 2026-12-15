"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Btn } from "./btn";

export function ShareProfile({ compact = false, card = false }: { compact?: boolean; card?: boolean }) {
  const [copied, setCopied] = useState(false);
  const label = card ? "Share player card" : "Share profile";
  async function share() {
    const url = location.origin + location.pathname + (card ? "#player-card" : "");
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(card ? "Player card link copied" : "Profile link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Copy this link", { description: <span className="select-all break-all">{url}</span>, duration: 15000 });
    }
  }
  return (
    <Btn onClick={share} aria-label={label} variant={compact ? "dark" : "outline"}
      className={compact ? "size-11 p-0 lg:hidden" : "px-4"}>
      {copied ? <Check className="size-4 text-emerald-300" /> : <Share2 className="size-4" />}
      {!compact && label}
    </Btn>
  );
}
