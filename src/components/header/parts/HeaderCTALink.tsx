"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

type Platform = "ios" | "android" | null;

function detect_platform(): Platform {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  // iPadOS udgiver sig for at være en Mac; berøringsskærmen afslører den.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  return null;
}

// Platformen skifter ikke undervejs, så der er intet at lytte på.
const no_subscribe = () => () => undefined;

export type HeaderCTALinkProps = Omit<React.ComponentProps<typeof Link>, "href"> & {
  href: string;
  /** Erstatter `href` på iPhone/iPad, fx App Store. */
  ios?: string | null;
  /** Erstatter `href` på Android, fx Google Play. */
  android?: string | null;
};

/**
 * Header-knappens link, der på telefonen går direkte til butikken i stedet for
 * en mellemside. Serveren (og computere) får `href`; platformen afgøres først i
 * browseren, så den cachede side er ens for alle.
 */
export function HeaderCTALink({
  href,
  ios,
  android,
  ...props
}: HeaderCTALinkProps): React.ReactElement {
  const platform = useSyncExternalStore(no_subscribe, detect_platform, () => null);
  const store = platform === "ios" ? ios : platform === "android" ? android : null;
  return <Link href={store || href} {...props} />;
}
