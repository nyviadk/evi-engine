"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Hvor browseren kan, driver CSS --morph direkte fra scrollen: så er logoet
// rigtigt fra første frame efter et reload midt på siden, før React hydrerer
// (ellers blinker app-ikonet). JS sætter kun loftet (--planio-morph-range).
const SCROLL_DRIVEN_CSS = `
@property --morph { syntax: "<number>"; inherits: true; initial-value: 0; }
@keyframes planio-morph { from { --morph: 0; } to { --morph: 1; } }
/* Plads til headeren ved ankre og tastaturfokus. Ikke scroll-padding på <html>:
   så ligger den sticky header selv i zonen, og fokus på fx sprogvælgeren
   scroller siden op (WebKit ignorerer en negativ scroll-margin ved tryk). */
body :not(header, header *) {
  scroll-margin-top: var(--planio-header-h, 0px);
}
@supports (animation-timeline: scroll()) {
  header:has([data-slot="planio-morph-driver"]) {
    animation: planio-morph linear both;
    animation-duration: auto;
    animation-timeline: scroll(root);
    animation-range: 0px var(--planio-morph-range, 150svh);
  }
  @media (prefers-reduced-motion: reduce) {
    header:has([data-slot="planio-morph-driver"]) {
      animation-timing-function: steps(2, jump-none);
    }
  }
}`;

// 1,5: ved 1 sluttede skiftet for brat lige som heroen forsvandt (brugeren,
// 2026-11-17). Skal matche fallbacken (150svh) i SCROLL_DRIVEN_CSS.
const PACE = 1.5;

/**
 * Driver logo-forvandlingen i headeren: sætter `--morph` på `<header>` med
 * scrollen, fra 0 øverst til 1 efter PACE × afstanden, til sidens første
 * sektion er scrollet ind under headeren (dog højst én skærm, på fx vilkårs-
 * siden er første sektion hele dokumentet). Lineært; med reduceret bevægelse
 * skiftes der i midten. Lægger også headerens højde i `--planio-header-h`, så
 * sticky elementer og ankre lander under headeren.
 */
export function PlanioMorphDriver(): React.ReactElement {
  const ref = useRef<HTMLSpanElement>(null);
  // Layoutet (og dermed headeren) bliver stående ved sideskift, men første
  // sektion er en ny, så der måles igen.
  const pathname = usePathname();

  useEffect(() => {
    const header = ref.current?.closest("header");
    if (!header) return;

    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const css_driven = CSS.supports("animation-timeline: scroll()");
    let section: Element | null = null;
    let range = 1;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (css_driven) return;
      const p = Math.min(Math.max(window.scrollY / range, 0), 1);
      header.style.setProperty(
        "--morph",
        (reduce.matches ? Math.round(p) : p).toFixed(4),
      );
    };

    // Sektionen skifter højde med skærmbredden, og når skrifterne er hentet.
    const resized = new ResizeObserver(() => measure());

    const measure = () => {
      // Slås op hver gang: sidens indhold kan komme efter headeren.
      const first = document.querySelector("#main section");
      if (first !== section) {
        if (section) resized.unobserve(section);
        if (first) resized.observe(first);
        section = first;
      }
      const header_h = header.offsetHeight;
      // Skærmhøjden tages ved måling, ikke ved hver resize: mobilens adresselinje
      // ændrer innerHeight under scroll og ville ellers flytte loftet.
      const screen = window.innerHeight - header_h;
      const section_end = section
        ? section.getBoundingClientRect().bottom + window.scrollY - header_h
        : screen;
      range = Math.max(1, Math.min(section_end, screen) * PACE);
      header.style.setProperty("--planio-morph-range", `${range}px`);
      root.style.setProperty("--planio-header-h", `${header_h}px`);
      update();
    };

    const on_scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    resized.observe(header);
    window.addEventListener("scroll", on_scroll, { passive: true });
    reduce.addEventListener("change", update);

    return () => {
      resized.disconnect();
      window.removeEventListener("scroll", on_scroll);
      reduce.removeEventListener("change", update);
      cancelAnimationFrame(frame);
      root.style.removeProperty("--planio-header-h");
    };
  }, [pathname]);

  return (
    <>
      {/* href + precedence: React 19 flytter den op i <head> (HTML tillader
          ikke <style> i <body>). */}
      <style href="planio-morph" precedence="evi">
        {SCROLL_DRIVEN_CSS}
      </style>
      <span ref={ref} hidden data-slot="planio-morph-driver" />
    </>
  );
}
