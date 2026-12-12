import { cn } from "@/src/lib/utils/cn";

export type EviSectionProps = React.ComponentProps<"section"> & {
  /** Semantisk element. Sidens footer skal fx være et `<footer>`. @default "section" */
  as?: "section" | "footer";
  /** Tema-klasse, fx "light", "dark", "primary-soft". @default "light" */
  theme?: string;
  /** Større top/bund padding på hero-sektioner. @default false */
  hero?: boolean;
  /** Drop top-padding når sektionen visuelt smelter sammen med den ovenfor. */
  collapsePadding?: boolean;
  /** Matcher vertikal gap til horisontal gap — bruges af "gitter"-layouts. */
  collapseGapY?: boolean;
  /** Altid fuld top-padding, også når heroen ligger på headerens flade — fx
   *  centered hero (kun tekst), der ser for tæt på nav'en ud. @default false */
  fullTopPadding?: boolean;
  /** Mindre top og bund — til page-end-båndet (footer): toppen adskiller fra
   *  sektionen over, bunden er sidekant-margin. @default false */
  compact?: boolean;
};

export function EviSection({
  as: Tag = "section",
  theme = "light",
  hero = false,
  collapsePadding = false,
  collapseGapY = false,
  fullTopPadding = false,
  compact = false,
  className,
  children,
  ...props
}: EviSectionProps): React.ReactElement {
  // Normale sektioner er symmetriske (top = bund); compact er page-end-båndet
  // (footer), også symmetrisk, men på det lille trin. En hero på headerens
  // flade hugger nav'en (lille top, globals.css: [data-hero="hug"]).
  const pb = compact ? "pb-10 md:pb-14" : "pb-24 md:pb-32";
  const pt = collapsePadding
    ? "pt-0"
    : compact
      ? "pt-10 md:pt-14"
      : "pt-24 md:pt-32";
  const hug = hero && !fullTopPadding && !collapsePadding && !compact;

  // collapseGapY matcher gap-y til gap-x → sammenhængende "gitter"-look (fx 3-kol grid).
  const gapY = collapseGapY ? "gap-y-4 md:gap-y-16" : "gap-y-12 md:gap-y-16";

  return (
    <Tag
      data-slot="evi-section"
      data-theme={theme}
      data-hero={hug ? "hug" : hero || undefined}
      className={cn(`theme-${theme}`, pt, pb, className)}
      {...props}
    >
      <div
        className={cn(
          // overflow-x-clip: dekorationer (fx EviBackdropImage) kan ikke lave
          // vandret side-scroll. Kun x — y visible, så børns overflow-x-auto virker.
          "@container/section isolate mx-auto grid max-w-evi grid-cols-12 gap-x-4 overflow-x-clip px-4 md:gap-x-16",
          gapY,
        )}
      >
        {children}
      </div>
    </Tag>
  );
}
