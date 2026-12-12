import type { Metadata } from "next";
import type { ReactElement } from "react";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { SliceZone } from "@prismicio/react";
import { asHTML, asText, isFilled } from "@prismicio/client";

import { components } from "@/slices";
import {
  build_translation_url_map,
  resolve_page_url,
} from "@/src/lib/prismic/paths";
import { get_evi_context, get_evi_page, get_evi_page_by_id } from "@/src/lib/prismic/context";
import { compute_slice_contexts, joins_footer } from "@/src/lib/prismic/slices";
import { DEFAULTS_COLORS } from "@/src/lib/theme/colors";
import { collectSchemaGraph } from "@/src/lib/seo/schemaCollector";
import { safeJsonLdStringify } from "@/src/lib/seo/safeJsonLdStringify";
import { is_staging_domain } from "@/src/lib/seo/domains";
import { og_locale } from "@/src/lib/seo/og-locale";
import { local_date } from "@/src/lib/utils/date";
import { share_image_url } from "@/src/lib/utils/imgix";
import { build_feed_pages, page_date, post_source } from "@/src/lib/prismic/feed";

type Params = Promise<{ lang: string; uid?: string[] }>;

export default async function Page(props: {
  params: Params;
}): Promise<ReactElement> {
  const { lang, uid } = await props.params;
  const prismic_uid = uid?.[uid.length - 1] ?? "home";

  // Fyr side-fetch parallelt med det globale context-batch. get_evi_context()
  // henter tree+settings+business+navigation; get_evi_page() henter selve
  // siden (med stille fallback til default-locale). De er uafhængige, så
  // de skal IKKE await'es sequentielt. cache() i context.ts sikrer at
  // tenant-lookup'et kun sker én gang selvom begge helpers internt bruger det.
  const [ctx, page] = await Promise.all([
    get_evi_context(),
    get_evi_page(prismic_uid, lang),
  ]);
  if (!ctx) return notFound();
  // Filstier (/ads.txt, /x.png) springer middleware over og lander her med
  // filnavnet som `lang`; uden tjekket faldt de tilbage til forsiden med 200.
  if (!ctx.tenant.locales.includes(lang)) return notFound();
  if (!page) return notFound();

  const { tree, tenant, settings, business, link_resolver, hostname } = ctx;

  // Home må kun tilgås på roden. Komplementær til middleware'ens
  // redirect_home_to_root: den fanger den bogstavelige /home-URL, DETTE fanger
  // en side hvis uid er "home" men nås via en ikke-home-sti. Samme regel, samme
  // status (308) — ret begge hvis reglen ændres.
  if (page.uid === "home" && uid && uid.length > 0) {
    permanentRedirect(resolve_page_url(page.id, lang, tree, tenant));
  }

  // Validér at URL-stien matcher parent_page-kæden
  // F.eks. /om-os/vores-historie/kontakt er kun gyldig
  // hvis kontakt → parent: vores-historie → parent: om-os
  const expected = tree.get(page.id);
  const actual = uid || ["home"];

  if (expected && expected.join("/") !== actual.join("/")) {
    redirect(resolve_page_url(page.id, lang, tree, tenant));
  }

  const colors = {
    light: settings?.data?.color_light || DEFAULTS_COLORS.color_light,
    dark: settings?.data?.color_dark || DEFAULTS_COLORS.color_dark,
    primary: settings?.data?.color_primary || DEFAULTS_COLORS.color_primary,
    secondary:
      settings?.data?.color_secondary || DEFAULTS_COLORS.color_secondary,
  };
  const sliceContexts = compute_slice_contexts(page.data.slices, colors);
  const timezone = settings?.data?.timezone || "Europe/Copenhagen";
  const feeds = (page.data.slices ?? []).flatMap((s) => (s.slice_type === "feed" ? [s] : []));
  const feedPages = feeds.length > 0
    ? build_feed_pages(ctx.pages, page.lang, tree, tenant, timezone)
    : undefined;
  // Opslagene ligger i Feeden på den side, en Feed viser (fx Nyheder); en
  // samleside henter dem derfra, så de kun skal skrives ét sted.
  const feedPosts = feeds.length > 0
    ? Object.fromEntries(
        (
          await Promise.all(
            [...new Set(feeds.map((s) =>
              isFilled.contentRelationship(s.primary.parent_page) ? s.primary.parent_page.id : page.id,
            ))].map(async (id) => {
              const doc = id === page.id ? page : await get_evi_page_by_id(id);
              const source = doc ? post_source(doc.data.slices ?? []) : null;
              return source ? ([id, source] as const) : null;
            }),
          )
        ).filter((entry) => entry !== null),
      )
    : undefined;
  const joinsFooter =
    ctx.footer != null &&
    joins_footer(page.data.slices, ctx.footer.data.background_theme, colors);

  // JSON-LD Schema
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const baseUrl = `${protocol}://${hostname}`;

  // Breadcrumbs med rigtige sidetitler: trail'en (fra sti-træets fetch) bærer
  // titlerne, page opløser hvert led til en fuld URL.
  const breadcrumbs = (ctx.breadcrumbTrails.get(page.id) ?? []).map((crumb) => ({
    name: crumb.title,
    url: `${baseUrl}${resolve_page_url(crumb.id, lang, tree, tenant)}`,
  }));

  // FAQ → FAQPage-schema: saml alle faq-slices' Q&A (kun udfyldte par). asHTML
  // bevarer links/lister i svaret (Answer.text tillader begrænset HTML) — kræver
  // link_resolver til interne Prismic-links. Alle par flettes til ÉN FAQPage
  // (Google: max én pr. side). pageUrl = samme udtryk som canonical.
  const pageUrl = `${baseUrl}${resolve_page_url(page.id, lang, tree, tenant)}`;
  const faqItems = page.data.slices
    .flatMap((s) => (s.slice_type === "faq" ? s.primary.items : []))
    .filter((it) => isFilled.richText(it.question) && isFilled.richText(it.answer))
    .map((it) => ({
      question: asText(it.question),
      answer: asHTML(it.answer, { linkResolver: link_resolver }),
    }));

  const schemaGraph = collectSchemaGraph({
    business: business?.data ?? null,
    baseUrl,
    pageUrl,
    breadcrumbs,
    siteName: settings?.data?.site_name,
    faqItems,
  });

  return (
    <>
      {/* Next scroller kun til toppen ved sideskift, hvis sidens første element
          er uden for skærmen. Siden starter under headeren, så en side scrollet
          mindre end headerens højde blev stående. Markøren ligger helt øverst. */}
      <span aria-hidden className="pointer-events-none absolute top-0 size-px" />
      {schemaGraph && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLdStringify(schemaGraph),
          }}
        />
      )}
      {/* Footeren ligger i layoutet, som ikke renderes igen ved klient-
          navigation; derfor et attribut her, som globals.css læser. */}
      <div data-slot="evi-page" data-joins-footer={joinsFooter || undefined}>
        <SliceZone
          slices={page.data.slices}
          components={components}
          context={{
            linkResolver: link_resolver,
            sliceContexts,
            lang,
            lastPublished: local_date(page.last_publication_date, timezone),
            published: page_date(page, timezone),
            pageId: page.id,
            feedPages,
            feedPosts,
          }}
        />
      </div>
    </>
  );
}

export async function generateMetadata(props: {
  params: Params;
}): Promise<Metadata> {
  const { lang, uid } = await props.params;
  const prismic_uid = uid?.[uid.length - 1] ?? "home";

  // Samme parallel-mønster som Page(): context-batch + side-fetch fyres
  // samtidig. get_evi_page håndterer locale-fallback internt, så metadata
  // og rendret indhold altid matcher.
  const [ctx, page] = await Promise.all([
    get_evi_context(),
    get_evi_page(prismic_uid, lang),
  ]);
  if (!ctx) return {};
  if (!ctx.tenant.locales.includes(lang)) return {};
  if (!page) return {};

  const { tree, tenant, settings, hostname } = ctx;
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const base_url = `${protocol}://${hostname}`;
  const metaTitle = page.data.meta_title;
  const siteName = settings?.data?.site_name;
  const isHome = page.uid === "home";

  const pageLabel =
    metaTitle || page.uid.charAt(0).toUpperCase() + page.uid.slice(1);

  let fullTitle: string;

  if (isHome && !metaTitle && siteName) {
    fullTitle = siteName;
  } else if (siteName) {
    // Pipe i metaTitle = kunden har selv styret sin branding — lad den stå.
    if (metaTitle?.includes("|")) {
      fullTitle = metaTitle;
    } else {
      fullTitle = `${pageLabel} | ${siteName}`;
    }
  } else {
    fullTitle = pageLabel;
  }
  const canonical_path = resolve_page_url(page.id, lang, tree, tenant);
  const full_canonical_url = `${base_url}${canonical_path}`;

  // Alternate Languages (hreflang)
  // Kun relevant når siden reelt findes på flere sprog. En enkeltsproget
  // tenant, eller en side der kun er publiceret på ét sprog, skal ikke
  // have hreflang — det er støj der forvirrer Google.
  // Vi inkluderer den aktuelle side som en syntetisk "translation" så map'en
  // indeholder alle sprog-versioner i én operation.
  const all_translations = [
    { id: page.id, uid: page.uid, lang },
    ...page.alternate_languages,
  ];
  const translation_urls = build_translation_url_map(
    all_translations,
    tree,
    tenant,
    base_url,
  );

  let alternate_langs: Record<string, string> | undefined;
  if (Object.keys(translation_urls).length > 1) {
    alternate_langs = translation_urls;
    // x-default: peger på default-locale versionen hvis den findes.
    // Findes den ikke (side ikke oversat til default), udelader vi x-default.
    const x_default_url = alternate_langs[tenant.default_locale];
    if (x_default_url) {
      alternate_langs["x-default"] = x_default_url;
    }
  }

  // OG image fallback: page.meta_image → (andre sprog end master) settings.
  // default_og_image_intl → settings.default_og_image → null. Settings findes
  // kun på master-sproget, derfor et separat felt til de øvrige sprog.
  // Hvis null, udelader vi images-arrayet helt — aldrig en tom <meta> tag.
  const defaults = settings?.data;
  const intl_image =
    lang !== tenant.default_locale && isFilled.image(defaults?.default_og_image_intl)
      ? defaults.default_og_image_intl.url
      : null;
  const og_source =
    (isFilled.image(page.data.meta_image) ? page.data.meta_image.url : null) ||
    intl_image ||
    (isFilled.image(defaults?.default_og_image) ? defaults.default_og_image.url : null);
  const og_image_url = og_source
    ? share_image_url(og_source, defaults?.color_light || DEFAULTS_COLORS.color_light)
    : null;

  const is_staging = is_staging_domain(hostname);

  return {
    title: fullTitle,
    description: page.data.meta_description,

    alternates: {
      canonical: full_canonical_url,
      languages: alternate_langs,
    },

    robots: is_staging
      ? { index: false, follow: false }
      : { index: true, follow: true },

    openGraph: {
      title: fullTitle,
      description: page.data.meta_description ?? undefined,
      url: full_canonical_url,
      siteName: siteName ?? undefined,
      locale: og_locale(lang),
      type: "website",
      ...(og_image_url && {
        images: [
          {
            url: og_image_url,
            width: 1200,
            height: 630,
            alt: fullTitle || "",
          },
        ],
      }),
    },

    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: page.data.meta_description,
      ...(og_image_url && { images: [og_image_url] }),
    },
  };
}
