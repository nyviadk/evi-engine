import { isFilled, type Content } from "@prismicio/client";

import { EviSection } from "@/src/components/layout/EviSection";
import { EviSplit } from "@/src/components/layout/EviSplit";
import { EviStack } from "@/src/components/layout/EviStack";
import { EviHeadingGroup } from "@/src/components/typography/EviHeadingGroup";
import { EviRichText } from "@/src/components/typography/EviRichText";
import { EviTitle } from "@/src/components/typography/EviTitle";
import { EviPhoneCarousel } from "@/src/components/ui/EviPhoneCarousel";
import { EviStoreButtons } from "@/src/components/ui/EviStoreButton";
import { PlanioSteps } from "@/src/components/planio/PlanioSteps";
import { has_rich_text } from "@/src/lib/prismic/fields";
import {
  resolve_slice_context,
  type EviPageSliceContext,
} from "@/src/lib/prismic/slices";

export type PlanioGetStartedLayoutProps = {
  slice: Content.PlanioGetStartedSlice;
  index: number;
  context: EviPageSliceContext;
};

/**
 * planio_get_started "default": vejen fra download til første dag som trin på en
 * stiplet sti, der ender i stjernen. Butiksknapperne (og QR-koderne på computer)
 * står i første trin, telefonerne ved siden af.
 */
export function PlanioGetStartedLayout({
  slice,
  index,
  context,
}: PlanioGetStartedLayoutProps): React.ReactElement | null {
  const { linkResolver, lang } = context;
  const { theme, isHero, collapsePadding } = resolve_slice_context(context, index);
  const p = slice.primary;
  const steps = (p.steps ?? []).filter((step) => has_rich_text(step.title, step.body));
  if (!has_rich_text(p.heading, p.body) && steps.length === 0) return null;

  const text = (
    <EviStack gap="xl">
      <EviHeadingGroup
        title={p.heading}
        description={p.body}
        linkResolver={linkResolver}
        isHero={isHero}
        align="start"
        mobileAlign="start"
        // Let vægt, så fed tekst i overskriften står frem (som tidslinjen).
        className="[&>h1]:font-light [&>h2]:font-light"
      />
      {steps.length > 0 && (
        <PlanioSteps>
          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            return (
              <PlanioSteps.Step key={i} marker={last && steps.length > 1 ? "star" : i + 1} last={last}>
                {isFilled.richText(step.title) && (
                  <EviTitle field={step.title} linkResolver={linkResolver} size="lg" />
                )}
                <EviRichText field={step.body} linkResolver={linkResolver} className="max-w-prose" />
                {i === 0 && (
                  <EviStack className="mt-3">
                    <EviStoreButtons
                      primary={p.cta_link}
                      secondary={p.cta_link_secondary}
                      linkResolver={linkResolver}
                      lang={lang}
                      qr={p.show_qr}
                      qrPlacement="beside"
                      justify="start"
                    />
                  </EviStack>
                )}
              </PlanioSteps.Step>
            );
          })}
        </PlanioSteps>
      )}
    </EviStack>
  );

  return (
    <EviSection
      theme={theme}
      hero={isHero}
      collapsePadding={collapsePadding}
      data-slot="planio-get-started"
    >
      {isFilled.image(p.screen) ? (
        <EviSplit preset="50-50" align="center">
          {text}
          <EviPhoneCarousel
            fields={[p.screen, p.screen_extra]}
            layout="inset"
            className="max-w-[min(28rem,calc(15rem+16vw))] @3xl/section:mx-auto"
          />
        </EviSplit>
      ) : (
        text
      )}
    </EviSection>
  );
}
