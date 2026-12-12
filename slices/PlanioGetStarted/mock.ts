// SYNTETISK MOCK-DATA — bruges kun til slice-preview-generering.
// Se R4.7 i regelbogen (memory: project_rulebook.md). planio_-slices må bruge
// My Planio-indhold i stedet for PERSONA.

import type { Content, ImageField, RichTextField } from "@prismicio/client";
import type { EviPageSliceContext } from "@/src/lib/prismic/slices";
import { h3, line } from "@/src/lib/preview/mockFields";

export const context: EviPageSliceContext = {
  linkResolver: () => "/",
  lang: "da-dk",
  sliceContexts: [{ theme: "primary-soft", isHero: false, collapsePadding: false }],
};

// Fuld-bredde sektion → block w-full (ellers kollapser layoutet i previewet).
export const previewWrapperClassName = "block w-full";

// My Planios egne skærmbilleder fra appen (Prismic-mediebiblioteket).
function screen(asset: string, alt: string): ImageField {
  return {
    id: asset.slice(0, 16),
    url: `https://images.prismic.io/myplanio/${asset}?auto=format,compress`,
    alt,
    copyright: null,
    dimensions: { width: 828, height: 1792 },
    edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
  } as unknown as ImageField;
}

type Primary = Content.PlanioGetStartedSliceDefaultPrimary;

const store = (url: string): Primary["cta_link"] => ({ link_type: "Web", url, target: "_blank" });

const heading: RichTextField = [
  {
    type: "heading2",
    text: "Fra download til din første dag",
    spans: [{ type: "strong", start: 17, end: 31 }],
    direction: "ltr",
  },
];

export const mock: Record<string, Content.PlanioGetStartedSlice> = {
  default: {
    id: "mock-planio_get_started-default",
    slice_type: "planio_get_started",
    slice_label: null,
    variation: "default",
    version: "scaffold",
    items: [],
    primary: {
      heading,
      body: line("Appen tilpasser sig dig fra første skærm."),
      steps: [
        { title: h3("Hent appen"), body: line("Gratis og uden reklamer.") },
        {
          title: h3("Gør appen til din"),
          body: line(
            "Ingen hverdag er ens. Velkomsten spørger ind til din, så appen passer til dig fra start.",
          ),
        },
        {
          title: h3("Planlæg din første dag"),
          body: line("Læg dagen efter den energi, du har. Giv det en uge, og mærk forskellen."),
        },
      ],
      cta_link: store("https://apps.apple.com/dk/app/min-planio/id6744327407"),
      cta_link_secondary: store("https://play.google.com/store/apps/details?id=com.planio"),
      show_qr: true,
      screen: screen(
        "atJesy9N346Wyz9t_my-planio-velkomst-2x-da.png",
        "My Planio: Velkomsten under en nattehimmel. Planlæg efter den energi, du har.",
      ),
      screen_extra: screen(
        "LoamXZiJdPNaNXi9_my-planio-egen-farve-2x-da.png",
        "My Planio: Dagen som tidslinje i egen farve, lavendel.",
      ),
      background_theme: "Primær blød",
    },
  },
};
