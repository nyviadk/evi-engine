import { isFilled, type ImageField } from "@prismicio/client";
import type { CSSProperties } from "react";
import { EviImage } from "@/src/components/ui/EviImage";
import { EviPhoneMockup } from "@/src/components/ui/EviPhoneMockup";
import { cn } from "@/src/lib/utils/cn";

export type EviPhoneCalloutProps = Omit<
  React.ComponentProps<"div">,
  "children"
> & {
  /** Hele skærmbilledet: telefonen, der står dæmpet bagved som kontekst. */
  screen: ImageField;
  /**
   * Et udsnit af samme skærmbillede (Prismic-beskæring), løftet ud foran i
   * læselig størrelse. Tomt → bare telefonen.
   */
  detail: ImageField;
};

// En iPhone er 414 punkter bred. Udsnittene vises med omtrent samme areal
// (i punkter²), så et højt ark bliver smallere end et lavt, men højst 78 %
// af appens egen størrelse.
const SCREEN_PT = 414;
const DETAIL_AREA_PT = 72000;
const DETAIL_MAX_SCALE = 0.78;

/**
 * Udsnittets bredde i rem (vist) og i px ved 1× (fuld størrelse i appen),
 * ud fra hvor stor en del af skærmen det dækker.
 */
function detail_size(
  screen: ImageField,
  detail: ImageField,
): { rem: number; px: number } | null {
  const full = screen.dimensions?.width;
  const w = detail.dimensions?.width;
  const h = detail.dimensions?.height;
  if (!full || !w || !h) return null;
  const pt = SCREEN_PT / full;
  const scale = Math.min(DETAIL_MAX_SCALE, Math.sqrt(DETAIL_AREA_PT / (w * pt * h * pt)));
  return { rem: (w * pt * scale) / 16, px: Math.round(w * pt) };
}

/**
 * Telefon med et udsnit foran: hele skærmen giver sammenhængen, udsnittet
 * gør det vigtige læseligt. Container-drevet, så den passer i en smal kolonne.
 */
// --detail-f = udsnittets andel af 22rem, så forskellen mellem kortene også
// holder, når en smal kolonne gør dem alle mindre.
export function EviPhoneCallout({
  screen,
  detail,
  className,
  style,
  ...rest
}: EviPhoneCalloutProps): React.ReactElement | null {
  if (!isFilled.image(screen)) return null;
  const size = isFilled.image(detail) ? detail_size(screen, detail) : null;
  if (size === null) return <EviPhoneMockup field={screen} className={className} />;

  return (
    // Rå grid: telefon og kort i samme celle, så de overlapper. Ingen Evi-
    // layoutkomponent stabler børn oven på hinanden.
    <div
      {...rest}
      data-slot="evi-phone-callout"
      className={cn(
        "@container mx-auto grid w-full max-w-120 grid-cols-1 grid-rows-1 items-start",
        "[--card-w:calc(min(22rem,86cqw)*var(--detail-f))] [--evi-phone-w:min(16rem,55cqw)]",
        className,
      )}
      style={{ ...style, "--detail-f": size.rem / 22 } as CSSProperties}
    >
      <EviPhoneMockup
        field={screen}
        className="col-start-1 row-start-1 ms-[calc((100%-min(22rem,86cqw))*0.25)] me-0 blur-[1.5px] brightness-88"
      />
      <EviImage
        field={detail}
        variant="plain"
        // Samme radius som telefonens skærm; Evis mindre radius lod arkets egne
        // runde hjørner titte frem som mørke spidser.
        rounded={false}
        // Fuld størrelse (fx 414px → 828 px på Retina): browseren skalerer så
        // originalen ned én gang. Med den viste bredde hentede imgix 750 px,
        // som browseren skalerede igen, og teksten blev blød.
        sizes={`${size.px}px`}
        // Som telefonens skærmbillede: skærpning gør den skrumpede UI-tekst
        // målbart skarpere (Laplace-varians 879 → 1168), tabsfrit format.
        imgixParams={{ auto: ["format"], lossless: true, sharp: 20 }}
        className="shadow-evi-xl col-start-1 row-start-1 ms-[min(22%,100%-var(--card-w))] mt-[calc(var(--evi-phone-w)*0.33)] w-(--card-w) rounded-[calc(var(--evi-phone-w)/10)] border border-current/10"
      />
    </div>
  );
}
