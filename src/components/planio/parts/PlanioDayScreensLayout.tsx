import { isFilled, type Content } from "@prismicio/client";

import { EviRow } from "@/src/components/layout/EviRow";
import { EviSection } from "@/src/components/layout/EviSection";
import { EviSplit } from "@/src/components/layout/EviSplit";
import { EviPhoneCarousel } from "@/src/components/ui/EviPhoneCarousel";
import { PlanioTimeline } from "@/src/components/planio/PlanioTimeline";
import { MomentText } from "@/src/components/planio/parts/PlanioDayLayout";
import { has_rich_text } from "@/src/lib/prismic/fields";
import {
  resolve_slice_context,
  type EviPageSliceContext,
} from "@/src/lib/prismic/slices";

export type PlanioDayScreensLayoutProps = {
  slice: Content.PlanioDaySliceScreens;
  index: number;
  context: EviPageSliceContext;
};

/**
 * planio_day "screens": samme tidslinje som "default", men hvert tidspunkt
 * viser rigtige skærmbilleder fra appen i stedet for de byggede kort.
 */
export function PlanioDayScreensLayout({
  slice,
  index,
  context,
}: PlanioDayScreensLayoutProps): React.ReactElement | null {
  const { linkResolver } = context;
  const { theme, isHero, collapsePadding } = resolve_slice_context(context, index);
  const p = slice.primary;
  const steps = p.steps.filter((step) => has_rich_text(step.title, step.body));
  if (!has_rich_text(p.heading, p.body) && steps.length === 0) return null;

  return (
    <EviSection
      theme={theme}
      hero={isHero}
      collapsePadding={collapsePadding}
      data-slot="planio-day"
    >
      <PlanioTimeline>
        <PlanioTimeline.Header
          title={p.heading}
          description={p.body}
          linkResolver={linkResolver}
          isHero={isHero}
        />
        {steps.length > 0 && (
          <PlanioTimeline.List>
            {steps.map((step, i) => {
              const text = (
                <MomentText
                  time={step.time}
                  title={step.title}
                  body={step.body}
                  linkResolver={linkResolver}
                />
              );
              const screens = [step.screen, step.screen_extra].filter((f) =>
                isFilled.image(f),
              );
              return (
                <PlanioTimeline.Item key={i}>
                  {screens.length > 0 ? (
                    <EviSplit preset="50-50" align="center">
                      {text}
                      <PlanioTimeline.Aside>
                        <EviPhoneCarousel
                          fields={screens}
                          layout={screens.length > 1 ? "tilted" : "row"}
                        />
                      </PlanioTimeline.Aside>
                    </EviSplit>
                  ) : (
                    <EviRow>{text}</EviRow>
                  )}
                </PlanioTimeline.Item>
              );
            })}
          </PlanioTimeline.List>
        )}
      </PlanioTimeline>
    </EviSection>
  );
}
