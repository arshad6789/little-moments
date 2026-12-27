"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cx } from "@/lib/utils";

const LINKS = [["/studio", "Studio"], ["/templates", "Templates"], ["/scrapbook", "Scrapbook"], ["/book", "Book"], ["/about", "About"]] as const;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const link = (href: string, name: string, big = false) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={cx("flex items-center rounded-md underline-offset-[6px] hover:underline", big ? "min-h-14 px-5 font-display text-2xl" : "min-h-10 px-3.5", path === href && "underline decoration-kraft decoration-2")}>
      {name}
    </Link>
  );
  return (
    <header className="fibre sticky top-0 z-40 border-b border-sand bg-paper">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center justify-between px-4 lg:px-8">
        <Link href="/" className="font-display text-[1.6rem] leading-none tracking-[-0.01em]">Little Moments</Link>
        <nav aria-label="Main" className="hidden gap-1 sm:flex">{LINKS.map(([h, n]) => link(h, n))}</nav>
        <button type="button" className="-mr-2 grid size-11 place-items-center sm:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && <nav id="menu" aria-label="Main" className="fibre absolute inset-x-0 top-full border-b border-sand bg-paper pb-4 shadow-card sm:hidden">{LINKS.map(([h, n]) => link(h, n, true))}</nav>}
    </header>
  );
}
