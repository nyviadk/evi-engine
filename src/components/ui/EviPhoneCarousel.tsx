import { isFilled, type ImageField } from "@prismicio/client";
import type { CSSProperties } from "react";
import { EviPhoneMockup } from "@/src/components/ui/EviPhoneMockup";
import { cn } from "@/src/lib/utils/cn";
import { resolve_phone_surface } from "@/src/lib/utils/surface";

/**
 * Desktop-komposition. Carousel/komposition-skiftet er CONTAINER-baseret
 * (@container/phones), ikke viewport: i en smal split-kolonne forbliver den
 * carousel, og folder først kompositionen ud når containeren er bred nok.
 * Hver værdi svarer 1-1 til et look fra "EviPhoneMockup — variationer".
 */
type PhoneLayout =
  | "row" // ren række (og solo når fields=1)
  | "tilted" // par der hælder mod hinanden (±6°)
  | "fan" // vifte, origin center (±12°, overlap)
  | "fan-top" // håndvifte, origin top (±12°, tops aligned)
  | "back-to-back" // 3D rotateY udad (±25°)
  | "perspective" // 3D rotateY 18° på hver
  | "floating" // skewY + drop-shadow
  | "masked" // vifte i gradient-boks, bund clippet
  | "inset"; // én telefon + en lille, der overlapper nederst til højre (også på mobil)

export type EviPhoneCarouselProps = {
  /** Screenshots — ét mockup pr. billede. Tomme felter skippes. */
  fields: ImageField[];
  /** Desktop-komposition. @default "row" */
  layout?: PhoneLayout;
  /** Boks-baggrund (Prismic-label) for layouts med container (masked) → `resolve_phone_surface`. */
  surface?: string | null;
  /** Solid eller gradient fill af boks-baggrunden (Prismic-label). */
  fill?: string | null;
  /** Eager-load billederne (above-the-fold) så de ikke flasher tomme. */
  eager?: boolean;
  /**
   * Preload det ene LCP-billede (hero med ét billede). Anvendes kun når der
   * reelt er ét billede — flere billeder skal ikke preloades (doc). @default false.
   */
  preload?: boolean;
  /**
   * "start": venstrestil telefoner, der står samlet, mens sektionen er stablet
   * (som EviSplit, @3xl/section), så de flugter med teksten over dem. @default "center"
   */
  mobileAlign?: "start" | "center";
  className?: string;
};

// "inset": den lille telefons bredde som brøkdel af den store, og hvor meget
// af dens egen bredde der ligger ind over den store.
const INSET_SIZE = 0.68;
const INSET_OVERLAP = 0.3;
// Samme loft som de andre layouts; samlet her, så "inset" kan justeres alene.
const INSET_MAX = "22.5rem";
const INSET_DVH = "31.6dvh";

const OVERLAP: Partial<Record<PhoneLayout, number>> = {
  fan: 0.31,
  "fan-top": 0.089,
  masked: 0.178,
};

/**
 * Kompositionens totale bredde i "telefon-bredder" (footprint / phoneWidth),
 * INKL. overlap OG rotations-bounding (en roteret ramme fylder bredere end
 * sin egen bredde; origin-top svinger bunden yderligere ud). Bruges til at
 * vælge phone-bredden så footprint ≤ ~90% af containeren — ellers overflow.
 */
function footprint(layout: PhoneLayout, count: number): number {
  const n = count;
  switch (layout) {
    case "row":
      return n + 0.08 * (n - 1);
    case "tilted": // ±6° bounding ≈ 1.21× pr. telefon
      return 1.21 * n + 0.09 * (n - 1);
    case "back-to-back": // rotateY smalner ≈ 0.92× pr. telefon
      return 0.92 * n + 0.067 * (n - 1);
    case "fan": // overlap 0.31 + ±12° yderkant-udsving ~0.4
      return n - 0.31 * (n - 1) + 0.4;
    case "fan-top": // overlap 0.089 + origin-top ±12° bund-udsving ~0.86
      return n - 0.089 * (n - 1) + 0.86;
    case "masked": // clippet (overflow-hidden) — footprint til sizing
      return n - 0.178 * (n - 1) + 1.06;
    case "perspective":
      return 1.05 * n;
    case "floating":
      return 1.12 * n;
    case "inset": // stor + lille (INSET_SIZE) minus overlappet
      return 1 + (n - 1) * INSET_SIZE * (1 - INSET_OVERLAP);
  }
}

/**
 * Per-telefon decoration som CSS-vars (--phone-transform / -shift / -origin).
 * globals.css folder dem kun ud når containeren er ≥430px, så en smal
 * kolonne / mobil-carousel står upright.
 */
function phoneStyle(
  layout: PhoneLayout,
  i: number,
  center: number,
): CSSProperties | undefined {
  const offset = i - center;
  const transform: string[] = [];
  const style: Record<string, string | number> = {};

  switch (layout) {
    case "tilted":
      // par: offset ±0.5 → ±6°; trio: ±1 → ±12°
      transform.push(`rotate(${(-offset * 12).toFixed(2)}deg)`);
      break;
    case "fan":
    case "fan-top":
    case "masked": {
      const unit = layout === "masked" ? 15 : 12;
      transform.push(`rotate(${(-offset * unit).toFixed(2)}deg)`);
      if (i > 0)
        style["--phone-shift"] =
          `calc(var(--evi-phone-w) * -${OVERLAP[layout]})`;
      if (layout !== "fan") style["--phone-origin"] = "top";
      style.zIndex = Math.round(10 - Math.abs(offset)); // center i front
      break;
    }
    case "back-to-back":
      // par: offset ±0.5 → rotateY ±25° (fronts udad)
      transform.push(`rotateY(${(offset * 50).toFixed(2)}deg)`);
      break;
    case "perspective":
      transform.push("rotateY(18deg)");
      break;
    case "floating":
      transform.push("rotate(-3deg) skewY(-2deg)");
      style.filter =
        "drop-shadow(0 30px 40px color-mix(in oklch, currentColor 22%, transparent))";
      break;
    case "row":
      break;
    case "inset":
      // Sat direkte (ikke via --phone-shift), så overlappet også gælder i en
      // smal kolonne; --phone-size skalerer kun den lille telefon.
      if (i > 0) {
        style["--phone-size"] = INSET_SIZE;
        style.marginLeft = `calc(var(--evi-phone-w) * -${INSET_OVERLAP})`;
        style.marginTop = "calc(var(--evi-phone-w) * 0.6)";
        style.zIndex = 1;
      }
      break;
  }

  if (transform.length) style["--phone-transform"] = transform.join(" ");
  return Object.keys(style).length ? (style as CSSProperties) : undefined;
}

/**
 * Lodret plads (komposition-mode) så roterende frames / skygger ikke dækker
 * teksten over/under. Rotation udvider bounding-boxen lodret; origin-top
 * svinger bunden langt ned; floating har en dyb drop-shadow. Udtrykt som
 * brøkdel af phone-bredden (skalerer med kompositionen), floating i fast px
 * fordi skyggen er fast. masked er clippet (egen h + overflow-hidden).
 */
const PAD_Y: Record<PhoneLayout, string> = {
  row: "",
  tilted: "@[430px]/phones:py-[calc(var(--evi-phone-w)*0.06)]",
  "back-to-back": "@[430px]/phones:py-[calc(var(--evi-phone-w)*0.02)]",
  fan: "@[430px]/phones:py-[calc(var(--evi-phone-w)*0.1)]",
  "fan-top":
    "@[430px]/phones:pt-[calc(var(--evi-phone-w)*0.04)] @[430px]/phones:pb-[calc(var(--evi-phone-w)*0.45)]",
  perspective: "",
  floating: "@[430px]/phones:pt-4 @[430px]/phones:pb-28",
  masked: "",
  inset: "",
};

/**
 * Reusable phone-showcase. CONTAINER-drevet (@container/phones): skalerer +
 * skifter layout efter SIN EGEN bredde, så den ligger lige så godt i en
 * EviSplit-kolonne som i fuld bredde.
 *
 * < 430px: snap-carousel (~1.6 telefon synlig hinter scroll). ≥430px folder
 * `layout` kompositionen ud. Højder capper ved ~65dvh via en dvh-term i bredden.
 */
export function EviPhoneCarousel({
  fields,
  layout = "row",
  surface,
  fill,
  eager = false,
  preload = false,
  mobileAlign = "center",
  className,
}: EviPhoneCarouselProps): React.ReactElement | null {
  const images = fields.filter((f) => isFilled.image(f));
  if (images.length === 0) return null;

  const count = images.length;
  // preload kun når der reelt er ÉT billede (utvetydigt LCP) — ellers ville
  // flere billeder konkurrere om at være LCP (doc fraråder).
  const preloadLcp = preload && count === 1;
  const center = (count - 1) / 2;
  const single = count === 1;
  // Ingen scroll: én telefon, eller en sammensat, der altid står samlet.
  const still = single || layout === "inset";
  const perspective = layout === "back-to-back" || layout === "perspective";

  // Composition-fit (≥430px container): phone-bredden = andel af container så
  // hele footprint'et (inkl. rotation) fylder ≤90cqw → skalerer ned uden
  // overflow. Stadig capped ved 360px + ~65dvh (min inde i --pw-desktop).
  // "inset" regner altid med pladsen til den lille telefon, så den store er
  // lige stor i alle søskende, også dem uden et ekstra billede.
  const fitFactor = Math.min(
    100,
    Math.max(20, Math.floor(90 / footprint(layout, layout === "inset" ? 2 : count))),
  );

  const gapClass =
    layout === "row"
      ? "@[430px]/phones:gap-[calc(var(--evi-phone-w)*0.08)]"
      : layout === "tilted"
        ? "@[430px]/phones:gap-[calc(var(--evi-phone-w)*0.09)]"
        : layout === "back-to-back"
          ? "@[430px]/phones:gap-[calc(var(--evi-phone-w)*0.067)]"
          : "@[430px]/phones:gap-0";

  return (
    <div
      data-slot="evi-phone-carousel"
      data-layout={layout}
      className={cn("col-span-12 w-full @container/phones", className)}
      style={
        {
          "--pw-mobile":
            layout === "inset"
              ? `min(${INSET_MAX},${fitFactor}cqw,${INSET_DVH})`
              : single
                ? "min(22.5rem,80cqw,31.6dvh)"
                : "min(22.5rem,60cqw,31.6dvh)",
          "--pw-desktop":
            layout === "inset"
              ? `min(${INSET_MAX},${fitFactor}cqw,${INSET_DVH})`
              : `min(22.5rem,${fitFactor}cqw,31.6dvh)`,
        } as CSSProperties
      }
    >
      <div
        data-slot="evi-phone-track"
        data-layout={layout}
        data-still={still || undefined}
        // role="group" samler telefonerne; ingen hardcodet aria-label (locale-
        // specifik) — hvert billede bærer sin egen Prismic-alt. tabIndex kun i
        // scroll-tilstand (flere billeder, smal container) så tastatur kan pil-scrolle.
        role="group"
        tabIndex={still ? undefined : 0}
        className={cn(
          "flex w-full gap-4 py-4",
          still
            ? cn(
                mobileAlign === "start" ? "justify-start @3xl/section:justify-center" : "justify-center",
                "@[430px]/phones:py-0",
              )
            : "snap-x snap-mandatory overflow-x-auto scroll-p-6 px-6 @[430px]/phones:snap-none @[430px]/phones:justify-center @[430px]/phones:overflow-visible @[430px]/phones:scroll-p-0 @[430px]/phones:px-0 @[430px]/phones:py-0",
          gapClass,
          perspective && "@[430px]/phones:perspective-[1400px]",
          layout === "inset" && "items-start",
          layout === "masked" &&
            cn(
              "rounded-evi @[430px]/phones:h-[calc(var(--evi-phone-w)*1.39)] @[430px]/phones:items-start @[430px]/phones:overflow-hidden @[430px]/phones:pt-[calc(var(--evi-phone-w)*0.178)]",
              resolve_phone_surface(surface, fill),
            ),
          PAD_Y[layout],
        )}
      >
        {images.map((field, i) => {
          return (
            <EviPhoneMockup
              key={i}
              field={field}
              eager={eager}
              preload={preloadLcp}
            // mx-0 slår EviPhoneMockups base-mx-auto fra: på et flex-item
            // opsluger auto-margins al fri plads og skubber telefonerne fra
            // hinanden (overskriver justify-center/gap/overlap).
              className="mx-0 shrink-0 snap-center"
              style={phoneStyle(layout, i, center)}
            />
          );
        })}
      </div>
    </div>
  );
}
