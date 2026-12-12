import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse, type NextRequest } from "next/server";
import { is_staging_domain } from "@/src/lib/seo/domains";
import { is_bot } from "./derive";
import { write_pageview } from "./pageview";
import { EVENT_KIND, QR_PAGE, STORE_HOSTS } from "./types";

// QR-koder ved butiksknapperne peger på /qr/<butikkens adresse uden https://>
// på sitets eget domæne. Middleware tæller scanningen som et butiksklik og
// sender videre til butikken; en scanning fra computerskærmen kan ellers ikke ses.

const PREFIX = "/qr/";

export function is_qr_path(pathname: string): boolean {
  return pathname.startsWith(PREFIX);
}

/** QR-kodens indhold for et butikslink på `hostname`. Andre links bruges uændret. */
export function qr_url(hostname: string, store_url: string): string {
  try {
    const url = new URL(store_url);
    if (!Object.hasOwn(STORE_HOSTS, url.hostname)) return store_url;
    return `https://${hostname}${PREFIX}${url.hostname}${url.pathname}${url.search}`;
  } catch {
    return store_url;
  }
}

/** Butikken, en /qr/-adresse peger på. Kun kendte butikker, så adressen ikke kan sende folk andre steder hen. */
export function qr_target(pathname: string, search: string): URL | null {
  if (!is_qr_path(pathname)) return null;
  try {
    const url = new URL(`https://${pathname.slice(PREFIX.length)}${search}`);
    return Object.hasOwn(STORE_HOSTS, url.hostname) && !url.username ? url : null;
  } catch {
    return null;
  }
}

async function record_scan(request: NextRequest, repo: string, hostname: string, store: string): Promise<void> {
  if (process.env.NODE_ENV === "development" || is_staging_domain(hostname)) return;
  const ua = request.headers.get("user-agent") ?? "";
  if (is_bot(ua)) return;
  const cf = await getCloudflareContext({ async: true });
  if (!cf?.env?.EVI_STATS) return;
  cf.ctx.waitUntil(
    write_pageview(
      cf.env,
      {
        repo,
        hostname,
        path: QR_PAGE,
        locale: "",
        referrer_host: store,
        from_path: "",
        country: cf.cf?.country ?? request.headers.get("cf-ipcountry") ?? "",
        asn: cf.cf?.asn != null ? String(cf.cf.asn) : "",
        as_org: cf.cf?.asOrganization ?? "",
        ip: request.headers.get("cf-connecting-ip") ?? "",
        ua,
        worker: request.headers.has("cf-worker") ? "1" : "",
        kind: EVENT_KIND,
      },
      Date.now(),
    ),
  );
}

/** Tæl scanningen og send videre. 302 uden cache, så hver scanning når os. */
export async function handle_qr(request: NextRequest, repo: string, hostname: string): Promise<NextResponse> {
  const target = qr_target(request.nextUrl.pathname, request.nextUrl.search);
  if (!target) return new NextResponse(null, { status: 404 });
  try {
    await record_scan(request, repo, hostname, target.hostname);
  } catch {
    // Tællingen må aldrig stoppe videresendelsen.
  }
  const response = NextResponse.redirect(target, 302);
  response.headers.set("cache-control", "no-store");
  return response;
}
