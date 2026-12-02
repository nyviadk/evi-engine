"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { STORE_HOSTS } from "@/src/lib/analytics/types";

function send(body: Record<string, string>): void {
  navigator.sendBeacon(
    "/api/evi/sync",
    new Blob([JSON.stringify(body)], { type: "application/json" }),
  );
}

/**
 * Tæller interne soft-navigationer (klik på <Link>) som serveren ikke kan se
 * pålideligt (RSC-fetches uden brugbart prefetch-signal). Fyrer KUN ved ægte
 * route-skift — en prefetch ændrer ikke URL'en, så `usePathname` skifter ikke,
 * og beaconen fyrer aldrig på prefetch. Første render = den hårde navigation
 * (allerede talt server-side) → springes over, så intet tælles dobbelt.
 *
 * sendBeacon → same-origin `/api/evi/sync` (first-party, ad-block-resistent);
 * `from` er den forrige sti (til aggregeret flow). Ingen cookie, ingen PII.
 * Tæller også klik på links til app-butikkerne (se nedenfor).
 */
export function EviBeacon({ locale }: { locale: string }): null {
  const pathname = usePathname();
  const prev = useRef<string | null>(null);

  useEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    if (from === null) return; // første load = hård nav, talt server-side

    send({ p: pathname, from, l: locale });
  }, [pathname, locale]);

  // Klik på butiksknapper (App Store/Google Play) forlader sitet, så serveren
  // ser dem aldrig. Delegeret lytter, så knapperne kan blive serverkomponenter;
  // auxclick fanger midterklik (ny fane). QR-koder kan ikke tælles.
  useEffect(() => {
    const on_click = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || !Object.hasOwn(STORE_HOSTS, link.hostname)) return;
      send({ e: "store", h: link.hostname, p: window.location.pathname, l: locale });
    };
    document.addEventListener("click", on_click, { capture: true });
    document.addEventListener("auxclick", on_click, { capture: true });
    return () => {
      document.removeEventListener("click", on_click, { capture: true });
      document.removeEventListener("auxclick", on_click, { capture: true });
    };
  }, [locale]);

  return null;
}
