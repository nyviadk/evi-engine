import { isFilled, type Content } from "@prismicio/client";

import { EviSection } from "@/src/components/layout/EviSection";
import { EviSplit } from "@/src/components/layout/EviSplit";
import { EviStack } from "@/src/components/layout/EviStack";
import { EviHeadingGroup } from "@/src/components/typography/EviHeadingGroup";
import { EviRichText } from "@/src/components/typography/EviRichText";
import { EviCheckList } from "@/src/components/ui/EviCheckList";
import { EviPhoneCarousel } from "@/src/components/ui/EviPhoneCarousel";
import { EviStoreButtons } from "@/src/components/ui/EviStoreButton";
import { has_rich_text } from "@/src/lib/prismic/fields";
import {
  resolve_slice_context,
  type EviPageSliceContext,
} from "@/src/lib/prismic/slices";

export type HeroAppLayoutProps = {
  slice: Content.HeroSliceApp;
  index: number;
  context: EviPageSliceContext;
};

/**
 * Hero-variation "app" — download-hero: overskrift, tekst, butiksknapper (med
 * QR-koder ved siden af på computer) og fakta til venstre, skærmbilleder i
 * telefoner til højre. Domain-part (Tailwind tilladt jf. R3.3).
 */
export function HeroAppLayout({
  slice,
  index,
  context,
}: HeroAppLayoutProps): React.ReactElement | null {
  const { linkResolver, lang } = context;
  const { theme, isHero, collapsePadding, eagerImages } = resolve_slice_context(context, index);
  const p = slice.primary;
  if (!has_rich_text(p.heading, p.body) && !isFilled.image(p.screen)) return null;

  const text = (
    <EviStack gap="xl">
      <EviHeadingGroup
        title={p.heading}
        description={p.body}
        linkResolver={linkResolver}
        isHero={isHero}
        align="start"
        mobileAlign="start"
      />
      <EviStoreButtons
        primary={p.cta_link}
        secondary={p.cta_link_secondary}
        linkResolver={linkResolver}
        lang={lang}
        qr={p.show_qr}
        qrPlacement="beside"
        justify="start"
      />
      <EviCheckList
        field={p.facts}
        linkResolver={linkResolver}
        direction="row"
        className="[&_.evi-prose]:text-base"
      />
      {/* Kun ved siden af QR-koderne, så kun på computer. */}
      {p.show_qr && (
        <EviRichText
          field={p.qr_note}
          linkResolver={linkResolver}
          className="hidden md:block [&_p]:m-0"
        />
      )}
    </EviStack>
  );

  return (
    <EviSection
      theme={theme}
      hero={isHero}
      collapsePadding={collapsePadding}
      data-slot="hero-app"
    >
      {isFilled.image(p.screen) ? (
        <EviSplit preset="50-50" align="center">
          {text}
          <EviPhoneCarousel
            fields={[p.screen, p.screen_extra]}
            layout="inset"
            eager={eagerImages}
            className="max-w-[min(28rem,calc(15rem+16vw))] @3xl/section:mx-auto"
          />
        </EviSplit>
      ) : (
        text
      )}
    </EviSection>
  );
}
