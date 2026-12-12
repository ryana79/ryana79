import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({ className, asLink = true }: { className?: string; asLink?: boolean }) {
  const inner = (
    <span className={cn("inline-flex -skew-x-12 items-center gap-2 font-display text-[1.65rem] font-extrabold uppercase leading-none tracking-tight text-white", className)}>
      <span className="text-[1.55em] leading-none tracking-[-0.07em] text-[#429cff]">22</span> NEXT GEN
    </span>
  );
  if (!asLink) return inner;
  return (
    <Link href="/" aria-label="22 NEXT GEN home" className="inline-flex items-center">
      {inner}
    </Link>
  );
}
