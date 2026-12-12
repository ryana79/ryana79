"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { NAV } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Wordmark } from "./logo";
import { ButtonLink } from "./btn";

export function Navbar({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeMenus = () => {
      setMobileOpen(false);
      setOpenMenu(null);
    };
    desktop.addEventListener("change", closeMenus);
    return () => desktop.removeEventListener("change", closeMenus);
  }, []);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobileOpen(false);
    setOpenMenu(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#040c18]">
      <nav ref={navRef} aria-label="Primary" className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8 lg:h-[4.75rem]">
        <Wordmark />

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <li
              key={item.label}
              className="relative"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && item.children) setOpenMenu(null);
              }}
            >
              {item.children ? (
                <>
                  <button
                    type="button"
                    aria-expanded={openMenu === item.label}
                    onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpenMenu(item.label); }}
                    onClick={(e) => {
                      const hovering = e.detail > 0 && window.matchMedia("(hover: hover)").matches;
                      setOpenMenu(hovering || openMenu !== item.label ? item.label : null);
                    }}
                    className={cn("flex items-center gap-1 rounded-md px-2.5 py-3 font-display text-base font-semibold uppercase tracking-[0.085em] xl:px-3.5 xl:text-[1.075rem] transition-colors hover:text-sky-300", isActive(item.href) ? "text-white" : "text-white/85")}
                  >
                    {item.label}
                    <ChevronDown className={cn("size-4 transition-transform", openMenu === item.label && "rotate-180")} />
                  </button>
                  {openMenu === item.label ? (
                    <div className="absolute left-0 top-full w-72 pt-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1">
                      <div className="overflow-hidden rounded-lg border border-white/15 bg-[#0b192c] p-2 shadow-2xl">
                        {item.children.map((c) => (
                          <Link key={c.href} href={c.href} onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-3 transition hover:bg-white/[0.08]">
                            <span className="block font-display text-lg font-bold uppercase tracking-wide">{c.label}</span>
                            {c.description ? <span className="block text-xs text-white/65">{c.description}</span> : null}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : (
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn("relative rounded-md px-2.5 py-3 font-display text-base font-semibold uppercase tracking-[0.085em] xl:px-3.5 xl:text-[1.075rem] transition-colors hover:text-sky-300", isActive(item.href) ? "text-white" : "text-white/85")}
                >
                  {item.label}
                  {isActive(item.href) ? <span className="absolute inset-x-3.5 -bottom-0.5 h-0.5 bg-brand" /> : null}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="ghost" size="sm">
            {signedIn ? "Dashboard" : "Log In"}
          </ButtonLink>
          <ButtonLink href="/register" size="sm" className="h-10 tracking-wider">
            Create Profile <ArrowUpRight aria-hidden className="size-4" />
          </ButtonLink>
        </div>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden" aria-label="Open menu">
            <Menu className="size-6" />
          </SheetTrigger>
          <SheetContent side="right" showCloseButton={false} className="gap-0 border-none bg-[#061120] data-[side=right]:w-full sm:max-w-md">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
              <Wordmark asLink={false} />
              <SheetClose aria-label="Close menu" className="grid size-11 place-items-center"><X className="size-6" /></SheetClose>
            </div>
            <MobileMenu signedIn={signedIn} isActive={isActive} onSelect={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  );
}

function MobileMenu({ signedIn, isActive, onSelect }: { signedIn: boolean; isActive: (href: string) => boolean; onSelect: () => void }) {
  return (
    <>
      <nav className="min-h-0 flex-1 overflow-y-auto px-5 pt-2" aria-label="Mobile">
        <ul>
          {NAV.map((item) =>
            item.children ? (
              <li key={item.label} className="border-b border-white/10 py-2">
                <p className="px-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-300">{item.label}</p>
                <ul className="mt-1">
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <Link
                        href={child.href} onClick={onSelect}
                        aria-current={isActive(child.href) ? "page" : undefined}
                        className={cn("flex min-h-11 items-center rounded-lg px-2 font-display text-xl font-bold uppercase tracking-wide", isActive(child.href) ? "text-brand" : "text-white")}
                      >
                        {child.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={item.href} className="border-b border-white/10">
                <Link
                  href={item.href} onClick={onSelect}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn("flex min-h-14 items-center font-display text-2xl font-bold uppercase tracking-wide", isActive(item.href) ? "text-brand" : "text-white")}
                >
                  {item.label}
                </Link>
              </li>
            ),
          )}
        </ul>
      </nav>
      <div className="grid gap-2 border-t border-white/10 bg-[#040c18] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ButtonLink href="/register" size="md" onClick={onSelect} className="w-full">Create Athlete Profile</ButtonLink>
        <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="outline" size="md" onClick={onSelect} className="w-full">
          {signedIn ? "Dashboard" : "Log In"}
        </ButtonLink>
      </div>
    </>
  );
}
