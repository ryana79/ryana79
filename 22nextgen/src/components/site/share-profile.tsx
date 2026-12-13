"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { Btn } from "./btn";

export function ShareProfile() {
  const [status, setStatus] = useState("");
  async function share() {
    const url = location.origin + location.pathname;
    setStatus("");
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
      setStatus("Profile link copied");
    } catch {
      setStatus(url);
    }
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Btn onClick={share} variant="outline"><Share2 className="size-4" />Share profile</Btn>
      <span role="status" className="select-all text-sm break-all text-sky-200">{status}</span>
    </div>
  );
}
