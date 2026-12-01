import { isFilled, type ImageField } from "@prismicio/client";
import { PrismicNextImage } from "@prismicio/next";
import { cn } from "@/src/lib/utils/cn";
import { lqip_url } from "@/src/lib/utils/imgix";

/** Skærmen er enten et app-screenshot eller eget indhold (fx en HTML-bygget app-skærm). */
type EviPhoneMockupScreen =
  | { field: ImageField; children?: never }
  | { field?: never; children: React.ReactNode };

export type EviPhoneMockupProps = Omit<
  React.ComponentProps<"div">,
  "children"
> &
  EviPhoneMockupScreen & {
  /**
   * Eager-load billedet (above-the-fold) via loading="eager", så rammen ikke
   * flasher tom før billedet loader. Next 16: `priority` er deprecated, og
   * doc'en anbefaler loading="eager" frem for `preload` i de fleste tilfælde.
   * @default false (lazy).
   */
  eager?: boolean;
  /**
   * Preload via <link> i <head> (Next `preload`) — KUN til det ene LCP-billede
   * (hero med ét billede). Doc fraråder det ved flere mulige LCP-billeder og
   * sammen med `loading`. Vinder over `eager` (loading droppes da de ikke må
   * kombineres). @default false.
   */
  preload?: boolean;
};

/**
 * iPhone-inspireret ramme til app-screenshots. Alt i % / brøkdel af bredden så
 * proportioner holder ved scaling; indre radius = ydre − bezel → koncentriske
 * hjørner. Bredde via --evi-phone-w, så grupper kan skalere kompositionen 1-1.
 *
 * NB: globals.css opt'er `[data-slot="evi-phone-mockup"]` ud af global
 * corner-shape:squircle — ellers bliver kamera en squircle-firkant, ikke en cirkel.
 */
export function EviPhoneMockup({
  field,
  children,
  className,
  eager = false,
  preload = false,
  ...rest
}: EviPhoneMockupProps): React.ReactElement | null {
  const image = field && isFilled.image(field) ? field : null;
  if (!image && children == null) return null;

  const blurUrl = image ? lqip_url(image.url) : null;

  return (
    <div
      {...rest}
      data-slot="evi-phone-mockup"
      className={cn(
        // --frame-r/--frame-p = ydre radius + bezel som brøkdel af bredden (fluid).
        "relative mx-auto aspect-18/37 [--pw:var(--evi-phone-w,min(22.5rem,100%))] [--frame-r:calc(var(--pw)/7.5)] [--frame-p:calc(var(--pw)/30)] w-(--pw)",
        "rounded-(--frame-r) bg-evi-dark p-(--frame-p)",
        // currentColor (som shadow-evi): lys kant på mørke sektioner, usynlig på
        // lyse, hvor en lys kant om den mørke ramme ligner en hvid ring.
        "shadow-evi-lg border border-current/15",
        className,
      )}
    >
      {/* Dynamic Island — 86×22 → 23.9%×2.97%, top 18 → 2.43% (mindre end en rigtig, så den ikke dækker skærmbilledets statuslinje) */}
      <div
        aria-hidden
        className="absolute top-[2.43%] left-1/2 z-10 flex h-[2.97%] w-[23.9%] -translate-x-1/2 items-center justify-between rounded-full bg-evi-dark px-[3.3%]"
      >
        <div className="h-[13.33%] w-[36.36%] shrink-0 rounded-full bg-evi-light/20" />
        {/* Kamera — subtile primary tint, matches reference #0d1b2a/#1b263b look */}
        <div className="box-content aspect-square h-[33.33%] shrink-0 rounded-full border-2 border-evi-primary/20 bg-evi-primary/15" />
      </div>

      {/* Volume up — top 140 → 18.92%, height 50 → 6.76% */}
      <div
        aria-hidden
        className="absolute top-[18.92%] left-[-1.11%] h-[6.76%] w-[1.11%] rounded-l-full bg-evi-dark"
      />
      {/* Volume down — top 200 → 27.03% */}
      <div
        aria-hidden
        className="absolute top-[27.03%] left-[-1.11%] h-[6.76%] w-[1.11%] rounded-l-full bg-evi-dark"
      />
      {/* Power — top 160 → 21.62%, height 65 → 8.78% */}
      <div
        aria-hidden
        className="absolute top-[21.62%] right-[-1.11%] h-[8.78%] w-[1.11%] rounded-r-full bg-evi-dark"
      />

      {/* isolate = stacking context, så Next Image respekterer parent's
          overflow-hidden clip på rounded corners. bg = fallback bag LQIP-bluren. */}
      <div
        className="relative isolate size-full overflow-hidden rounded-[calc(var(--frame-r)-var(--frame-p))] bg-evi-dark bg-cover bg-center"
        style={blurUrl ? { backgroundImage: `url("${blurUrl}")` } : undefined}
      >
        {image ? (
          <PrismicNextImage
            field={image}
            fill
            // Uden sizes antager Next 100vw og henter et kæmpe billede. Mockup
            // er max ~360px og ~75vw på mobil; 414px giver 2×-skærmbilleder (828px) i
            // fuld størrelse på Retina, så de kun skaleres én gang.
            sizes="(min-width: 430px) 414px, 75vw"
            // Skrumpede skærmbilleder giver blød UI-tekst: imgix' skærpning gør
            // den målbart skarpere. Tabsfrit, for komprimeret AVIF + skærpning
            // gav farvede kanter på lille tekst ved 1× (+~10 KB pr. billede).
            imgixParams={{ auto: ["format"], lossless: true, sharp: 20 }}
            // preload (LCP) og loading må ikke kombineres → vælg én.
            {...(preload
              ? { preload: true }
              : { loading: (eager ? "eager" : "lazy") as "eager" | "lazy" })}
            className="object-cover select-none"
            fallbackAlt=""
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
