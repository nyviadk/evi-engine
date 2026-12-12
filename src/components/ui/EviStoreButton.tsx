import type { LinkField, LinkResolverFunction } from "@prismicio/client";
import { PrismicNextLink } from "@prismicio/next";

import { EviStack } from "@/src/components/layout/EviStack";
import { EviButton } from "@/src/components/ui/EviButton";
import { cn } from "@/src/lib/utils/cn";
import { EviQrCode } from "@/src/components/ui/EviQrCode";
import { is_link_filled } from "@/src/lib/prismic/links";
import { get_evi_tenant } from "@/src/lib/prismic/context";
import { qr_url } from "@/src/lib/analytics/qr";

// Butikkernes officielle badges (Apple: toolbox.marketingtools.apple.com,
// Google: play.google.com/intl/…/badges, beskåret til den synlige badge).
// Begge kræver deres egen grafik uændret; App Store skal stå først, og
// Google-badgen må ikke være mindre end de andre.
const STORES = [
  {
    host: "apps.apple.com",
    badge: { da: "/badges/app-store-da.svg", en: "/badges/app-store-en.svg" },
    ratio: { da: 119.66407 / 40, en: 119.66407 / 40 },
    label: { da: "Hent i App Store", en: "Download on the App Store" },
  },
  {
    host: "play.google.com",
    badge: { da: "/badges/google-play-da.png", en: "/badges/google-play-en.png" },
    ratio: { da: 646 / 192, en: 564 / 168 },
    label: { da: "Hent den på Google Play", en: "Get it on Google Play" },
  },
] as const;

// Apples minimum på skærm er 40px; begge vises i samme højde.
const BADGE_HEIGHT = 48;

type Store = (typeof STORES)[number];

function find_store(link: LinkField): Store | null {
  if (link.link_type !== "Web" || !("url" in link) || !link.url) return null;
  try {
    const host = new URL(link.url).hostname;
    return STORES.find((s) => host === s.host || host.endsWith(`.${s.host}`)) ?? null;
  } catch {
    return null;
  }
}

// Koden går via sitets eget domæne, så scanningen kan tælles (se analytics/qr).
// Lokalt og i previews uden rigtigt domæne bruges butikslinket direkte.
async function StoreQr({ url, className }: { url: string; className: string }): Promise<React.ReactElement> {
  const base = await get_evi_tenant();
  const host = base?.hostname;
  const value = host && !host.startsWith("localhost") ? qr_url(host, url) : url;
  return <EviQrCode value={value} className={className} />;
}

/** Et butikslink er nok i sig selv (badgen er teksten); andre links skal have tekst. */
function is_usable(link: LinkField): boolean {
  return is_link_filled(link) || find_store(link) !== null;
}

function badge_lang(lang?: string): "da" | "en" {
  return !lang || lang.startsWith("da") ? "da" : "en";
}

type QrPlacement = "below" | "beside";

export type EviStoreButtonProps = {
  field: LinkField;
  linkResolver: LinkResolverFunction;
  /** Sidens locale; vælger dansk eller engelsk badge. @default dansk */
  lang?: string;
  /** Vis en QR-kode til linket fra md (til at scanne fra computeren). */
  qr?: boolean;
  /** "below": stor kode under badgen. "beside": lille kode til venstre, samlet på et lyst kort. @default "below" */
  qrPlacement?: QrPlacement;
  /** Kun for links, der ikke er en app-butik. @default "solid" */
  appearance?: "solid" | "outline";
};

/**
 * Butikkens officielle badge, når linket går til App Store eller Google Play.
 * Andre links bliver en almindelig knap med linkets tekst.
 */
export function EviStoreButton({
  field,
  linkResolver,
  lang,
  qr = false,
  qrPlacement = "below",
  appearance = "solid",
}: EviStoreButtonProps): React.ReactElement | null {
  const store = find_store(field);
  if (!store) {
    if (!is_link_filled(field)) return null;
    return (
      <EviButton
        asChild
        variant={appearance === "solid" ? "primary" : "neutral"}
        appearance={appearance}
        size="lg"
      >
        <PrismicNextLink field={field} linkResolver={linkResolver} />
      </EviButton>
    );
  }

  const l = badge_lang(lang);
  const width = Math.round(BADGE_HEIGHT * store.ratio[l]);
  const url = "url" in field && field.url ? field.url : null;

  const qr_url_value = qr ? url : null;
  const badge = (
      <PrismicNextLink field={field} linkResolver={linkResolver} className="rounded-evi">
        {/* eslint-disable-next-line @next/next/no-img-element -- officiel badge-grafik fra public/; next/image ville omkode Googles PNG */}
        <img
          src={store.badge[l]}
          alt={store.label[l]}
          width={width}
          height={BADGE_HEIGHT}
          className="block"
        />
      </PrismicNextLink>
  );

  if (qrPlacement === "beside") {
    return (
      <EviStack
        direction="row"
        align="center"
        gap="sm"
        // Kortet samler kode og badge på computeren; på telefonen er der kun badgen.
        className={cn(qr_url_value && "md:rounded-evi md:bg-evi-light md:p-2 md:pe-3.5 md:text-evi-text-on-light")}
      >
        {qr_url_value && <StoreQr url={qr_url_value} className="hidden size-17 shrink-0 md:block" />}
        {badge}
      </EviStack>
    );
  }

  return (
    <EviStack gap="md" align="center">
      {badge}
      {qr_url_value && <StoreQr url={qr_url_value} className="hidden size-28 md:block" />}
    </EviStack>
  );
}

export type EviStoreButtonsProps = {
  primary: LinkField;
  secondary: LinkField;
  linkResolver: LinkResolverFunction;
  lang?: string;
  qr?: boolean;
  qrPlacement?: QrPlacement;
  /** @default "center" */
  justify?: "start" | "center";
};

/**
 * To butiks-badges side om side (under hinanden, når der ikke er plads), med
 * App Store først uanset feltrækkefølgen. Intet, når begge links er tomme.
 */
export function EviStoreButtons({
  primary,
  secondary,
  linkResolver,
  lang,
  qr,
  qrPlacement,
  justify = "center",
}: EviStoreButtonsProps): React.ReactElement | null {
  if (!is_usable(primary) && !is_usable(secondary)) return null;

  const app_store_first = find_store(secondary)?.host === "apps.apple.com";
  const [first, second] = app_store_first ? [secondary, primary] : [primary, secondary];

  // gap="md" (16px) ≥ butikkernes krav om fri luft på ¼ af badgens højde.
  return (
    <EviStack direction="row" wrap justify={justify} align="start" gap="md">
      <EviStoreButton field={first} linkResolver={linkResolver} lang={lang} qr={qr} qrPlacement={qrPlacement} />
      <EviStoreButton
        field={second}
        linkResolver={linkResolver}
        lang={lang}
        qr={qr}
        qrPlacement={qrPlacement}
        appearance="outline"
      />
    </EviStack>
  );
}
