import { isFilled, type Content } from "@prismicio/client";
import { PrismicNextLink } from "@prismicio/next";

import { EviSection } from "@/src/components/layout/EviSection";
import { EviRow } from "@/src/components/layout/EviRow";
import { EviAccordion, EviAccordionItem } from "@/src/components/ui/EviAccordion";
import { EviBox } from "@/src/components/ui/EviBox";
import { EviButton } from "@/src/components/ui/EviButton";
import { EviHeadingGroup } from "@/src/components/typography/EviHeadingGroup";
import { EviRichText } from "@/src/components/typography/EviRichText";
import {
  resolve_slice_context,
  type EviPageSliceContext,
} from "@/src/lib/prismic/slices";
import { resolve_heading_align } from "@/src/lib/prismic/align";
import { has_rich_text } from "@/src/lib/prismic/fields";
import { is_link_filled } from "@/src/lib/prismic/links";
import { long_date } from "@/src/lib/utils/date";
import { cn } from "@/src/lib/utils/cn";
import { split_highlights } from "./release-highlights";

export type ReleaseNotesDefaultLayoutProps = {
  slice: Content.ReleaseNotesSliceDefault;
  index: number;
  context: EviPageSliceContext;
};

type Release = Content.ReleaseNotesSliceDefaultPrimaryReleasesItem;

// Gruppe-overskrifter ("Vi har også rettet følgende fejl:") er afsnit lige før en
// liste: mindre end versionstitlen og med en kort streg i primærfarven.
const NOTES = cn(
  "[&_p:has(+ul)]:flex [&_p:has(+ul)]:items-center [&_p:has(+ul)]:gap-2.5 [&_p:has(+ul)]:text-[0.95rem]",
  "[&_p:has(+ul)]:before:h-0.75 [&_p:has(+ul)]:before:w-5 [&_p:has(+ul)]:before:shrink-0 [&_p:has(+ul)]:before:rounded-full [&_p:has(+ul)]:before:bg-evi-primary",
  "[&_p:has(+ul)_strong]:font-semibold [&_li>strong:first-child]:font-semibold [&_ul:not(:last-child)]:mb-9",
);

/** Nyeste dato først; udgivelser uden dato bevarer deres rækkefølge til sidst. */
function newest_first(releases: Release[]): Release[] {
  return [...releases].sort((a, b) =>
    (b.release_date ?? "").localeCompare(a.release_date ?? ""),
  );
}

/**
 * ReleaseNotes "default": sektion-header + udgivelser som accordion (samme
 * `<details>`-liste som FAQ), nyeste øverst og åben. Version og dato står over
 * titlen; datoen skrives ud på sidens sprog. Valgfri knap under listen.
 * Domain-part (Tailwind tilladt, R3.3).
 */
export function ReleaseNotesDefaultLayout({
  slice,
  index,
  context,
}: ReleaseNotesDefaultLayoutProps): React.ReactElement | null {
  const { linkResolver, lang = "da-dk" } = context;
  const { theme, isHero, collapsePadding } = resolve_slice_context(
    context,
    index,
  );
  const p = slice.primary;

  const releases = newest_first(
    (p.releases ?? []).filter((r) => has_rich_text(r.title, r.notes)),
  );
  const align = resolve_heading_align(p.heading_align);
  const has_cta = is_link_filled(p.cta_link);
  if (!has_rich_text(p.heading, p.body) && releases.length === 0) return null;

  return (
    <EviSection
      theme={theme}
      hero={isHero}
      collapsePadding={collapsePadding}
      data-slot="release-notes"
    >
      <EviHeadingGroup
        title={p.heading}
        description={p.body}
        linkResolver={linkResolver}
        isHero={isHero}
        align={align}
        mobileAlign="start"
      />
      {releases.length > 0 && (
        <EviRow>
          <EviAccordion
            className={cn(
              // Fast størrelse: titlen må ikke vokse, når versionen åbnes.
              "w-full max-w-3xl [&_summary_h3]:text-lg md:[&_summary_h3]:text-xl",
              align === "center" && "mx-auto",
            )}
          >
            {releases.map((release, i) => {
              const version = isFilled.keyText(release.version)
                ? release.version
                : null;
              const date = isFilled.date(release.release_date)
                ? release.release_date
                : null;
              const { before, highlights, after } = split_highlights(release.notes);
              return (
                <EviAccordionItem
                  key={i}
                  open={i === 0}
                  summary={
                    <>
                      {(version || date) && (
                        <span className="mb-1 block text-sm opacity-75">
                          {version}
                          {version && date && " · "}
                          {date && (
                            <time dateTime={date}>{long_date(date, lang)}</time>
                          )}
                        </span>
                      )}
                      <EviRichText.Raw field={release.title} linkResolver={linkResolver} />
                    </>
                  }
                >
                  <EviRichText
                    field={before}
                    linkResolver={linkResolver}
                    className={cn("mb-6 max-w-prose [&_p]:mt-0", NOTES)}
                  />
                  {highlights.length > 0 && (
                    <EviBox
                      surface="Primær"
                      size="compact"
                      className="mb-6 max-w-prose divide-y divide-current/12 py-1 sm:py-1 md:py-1"
                    >
                      {highlights.map((h, j) => (
                        <EviRichText
                          key={j}
                          field={[...h.title, ...h.body]}
                          linkResolver={linkResolver}
                          className="py-3 [&_h4]:m-0 [&_h4]:text-base [&_h4]:font-semibold [&_p]:m-0 [&_p]:text-[0.9rem]"
                        />
                      ))}
                    </EviBox>
                  )}
                  <EviRichText
                    field={after}
                    linkResolver={linkResolver}
                    className={cn("max-w-prose [&_p]:mt-0", NOTES)}
                  />
                </EviAccordionItem>
              );
            })}
          </EviAccordion>
        </EviRow>
      )}
      {has_cta && (
        <EviRow className={cn(align === "center" && "md:text-center")}>
          <EviButton asChild variant="primary" appearance="solid">
            <PrismicNextLink field={p.cta_link} linkResolver={linkResolver} />
          </EviButton>
        </EviRow>
      )}
    </EviSection>
  );
}
