"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, House, Menu, Trophy, Users, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ICED_OUT } from "@/lib/events/iced-out";
import { NAV } from "@/lib/site";
import { ShareProfile } from "./share-profile";
import { Wordmark } from "./logo";
import { ButtonLink } from "./btn";

const main = [
  { href: "/", label: "Home", icon: House },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/combine-results", label: "Results", icon: Trophy },
  { href: "/athletes", label: "Athletes", icon: Users },
];

export function Navbar({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const more = NAV.some(({ href }) => active(href));
  const items = NAV.map(({ href, label }) => (
    <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active(href) ? "page" : undefined}
      className="flex min-h-12 items-center justify-between rounded-lg px-3 font-medium hover:bg-white/10 aria-current:text-sky-300">
      {label}<ChevronRight className="size-4 text-sky-300" />
    </Link>
  ));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#040c18]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 lg:h-[4.75rem]">
          <Wordmark />
          <nav aria-label="Primary" className="hidden items-center gap-2 font-display text-lg font-semibold uppercase tracking-wider lg:flex">
            {main.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
                className="grid h-12 place-items-center border-b-2 border-transparent px-3 transition-colors hover:text-sky-300 aria-current:border-blue-500 aria-current:text-sky-300">{label}</Link>
            ))}
            <SheetTrigger className="flex h-12 items-center gap-1 px-3 uppercase hover:text-sky-300 data-[active=true]:text-sky-300" data-active={more}>
              More <ChevronDown className="size-4" />
            </SheetTrigger>
          </nav>
          <div className="flex items-center gap-2">
            {path.startsWith("/athletes/") && <ShareProfile compact />}
            <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="ghost" className="px-3">{signedIn ? "Dashboard" : "Log in"}</ButtonLink>
            <ButtonLink href={ICED_OUT.signupUrl} external className="hidden lg:flex">Register</ButtonLink>
          </div>
        </div>
      </header>
      <nav aria-label="Mobile" className="family-dock lg:hidden">
        {main.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}><Icon aria-hidden />{label}</Link>
        ))}
        <SheetTrigger data-active={more}><Menu aria-hidden />More</SheetTrigger>
      </nav>
      <SheetContent side="right" showCloseButton={false} className="gap-2 overflow-y-auto border-white/10 bg-[#061120] p-5 pb-[max(24px,env(safe-area-inset-bottom))] data-[side=right]:w-full sm:max-w-sm">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <SheetTitle className="text-3xl uppercase">More</SheetTitle>
          <SheetClose aria-label="Close menu" className="grid size-11 place-items-center"><X /></SheetClose>
        </div>
        <nav aria-label="More pages">{items}</nav>
        <ButtonLink href={ICED_OUT.signupUrl} external onClick={() => setOpen(false)}>Register for ICED OUT</ButtonLink>
        <ButtonLink href="/register" variant="outline" onClick={() => setOpen(false)}>Create parent account</ButtonLink>
      </SheetContent>
    </Sheet>
  );
}
