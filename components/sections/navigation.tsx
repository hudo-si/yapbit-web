"use client";

import Image from "next/image";
import { useRef } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const sections = [
  ["About", "#about"],
  ["Playground", "#playground"],
  ["FAQ", "#faq"],
  ["Contact", "#contact"],
];

export function Navigation() {
  const menu = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  const links = sections.map(([name, href]) => (
    <a key={href} href={href} onClick={closeMenu}
      className="flex min-h-11 items-center rounded-lg text-[15px] font-medium tracking-tight text-white/85 hover:text-white motion-safe:transition-colors">
      {name}
    </a>
  ));

  return (
    <header className="hero-nav z-10 flex items-center justify-between">
      <a href="#top" aria-label="Yapbit home" className="inline-flex min-h-11 items-center gap-1.5 text-[1.35rem] font-semibold tracking-headline sm:text-2xl">
        <Image src="/logo.webp" alt="" width={32} height={32} unoptimized className="size-7 object-contain sm:size-8" />
        Yapbit
      </a>
      <nav aria-label="Main navigation" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 min-[850px]:flex">
        {links}
      </nav>
      <div className="flex items-center gap-2">
        <a href="#early-access" onClick={closeMenu} className="button white-button gap-2 whitespace-nowrap px-3.5 text-[14px] sm:px-5">
          <span className="sm:hidden">Early access</span>
          <span className="hidden sm:inline">Get early access</span>
          <ArrowUpRight size={16} className="hidden sm:block" aria-hidden="true" />
        </a>
        <details
          ref={menu}
          className="group min-[850px]:hidden"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              closeMenu();
              menu.current?.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label="Navigation menu" className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-white/20 bg-white/10 [&::-webkit-details-marker]:hidden">
            <Menu size={20} className="group-open:hidden" aria-hidden="true" />
            <X size={20} className="hidden group-open:block" aria-hidden="true" />
          </summary>
          <nav aria-label="Mobile navigation" className="absolute inset-x-0 top-[calc(100%+0.5rem)] grid rounded-3xl border border-white/20 bg-ink/95 px-6 py-3 shadow-panel backdrop-blur-lg">
            {links}
          </nav>
        </details>
      </div>
    </header>
  );
}
