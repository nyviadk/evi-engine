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

// En iPhone er 414 punkter bred; udsnittet vises ved 85 % af appens egen
// størrelse og højst 24rem højt, så høje ark ikke rager ud under telefonen.
const SCREEN_PT = 414;
const DETAIL_SCALE = 0.85;
const DETAIL_MAX_H_REM = 24;

/** Udsnittets bredde i rem, ud fra hvor stor en del af skærmen det dækker. */
function detail_width_rem(screen: ImageField, detail: ImageField): number | null {
  const full = screen.dimensions?.width;
  const w = detail.dimensions?.width;
  const h = detail.dimensions?.height;
  if (!full || !w || !h) return null;
  const pt = SCREEN_PT / full;
  const scale = Math.min(DETAIL_SCALE, (DETAIL_MAX_H_REM * 16) / (h * pt));
  return (w * pt * scale) / 16;
}

/**
 * Telefon med et udsnit foran: hele skærmen giver sammenhængen, udsnittet
 * gør det vigtige læseligt. Container-drevet, så den passer i en smal kolonne.
 */
export function EviPhoneCallout({
  screen,
  detail,
  className,
  style,
  ...rest
}: EviPhoneCalloutProps): React.ReactElement | null {
  if (!isFilled.image(screen)) return null;
  const width = isFilled.image(detail) ? detail_width_rem(screen, detail) : null;
  if (width === null) return <EviPhoneMockup field={screen} className={className} />;

  return (
    // Rå grid: telefon og kort i samme celle, så de overlapper. Ingen Evi-
    // layoutkomponent stabler børn oven på hinanden.
    <div
      {...rest}
      data-slot="evi-phone-callout"
      className={cn(
        "@container mx-auto grid w-full max-w-120 grid-cols-1 grid-rows-1 items-start",
        "[--card-w:min(var(--detail-w),75cqw)] [--evi-phone-w:min(15rem,47cqw)]",
        className,
      )}
      style={{ ...style, "--detail-w": `${width}rem` } as CSSProperties}
    >
      <EviPhoneMockup
        field={screen}
        className="col-start-1 row-start-1 ms-[6%] me-0 opacity-55 saturate-70"
      />
      <EviImage
        field={detail}
        variant="plain"
        // Samme radius som telefonens skærm; Evis mindre radius lod arkets egne
        // runde hjørner titte frem som mørke spidser.
        rounded={false}
        sizes={`${Math.ceil(width * 16)}px`}
        className="shadow-evi-lg col-start-1 row-start-1 ms-[min(22%,100%-var(--card-w))] mt-[calc(var(--evi-phone-w)*0.2)] w-(--card-w) rounded-[calc(var(--evi-phone-w)/10)]"
      />
    </div>
  );
}
