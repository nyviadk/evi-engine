import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { createTenantClient } from "@/prismicio";
import { find_hostnames_by_repo, get_tenant_config } from "@/src/lib/kv/tenants";
import { build_tree_from_docs, resolve_page_url } from "@/src/lib/prismic/paths";
import { is_staging_domain } from "@/src/lib/seo/domains";

// IndexNow (Bing, Yandex, Seznam m.fl.): når en side udgives, får søgemaskinerne
// besked med det samme i stedet for at vente på næste crawl. Ejerskab bevises
// med en nøglefil i domænets rod (/<nøgle>.txt), som middleware serverer.

const ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_PATH = /^\/([0-9a-f]{32})\.txt$/;

async function secret(): Promise<string> {
  const cf = await getCloudflareContext({ async: true }).catch(() => null);
  return cf?.env?.EVI_STATS_SECRET ?? "";
}

/**
 * Nøglen pr. domæne: HMAC af domænet med Evi Stats' hemmelighed (eget formål
 * i beskeden), så den kan regnes ud igen uden lager, og ingen udefra kan
 * indsende adresser for vores domæner.
 */
export async function indexnow_key(hostname: string, key_secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(key_secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`indexnow:${hostname}`)));
  return Array.from(sig.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Svar på /<nøgle>.txt; alle andre .txt-stier (undtagen robots.txt) giver 404. */
export async function handle_indexnow_key(pathname: string, hostname: string): Promise<NextResponse> {
  const match = KEY_PATH.exec(pathname);
  const s = match ? await secret() : "";
  if (match && s && match[1] === (await indexnow_key(hostname, s))) {
    return new NextResponse(match[1], {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" },
    });
  }
  return new NextResponse("Not found", { status: 404 });
}

/** Rigtige domæner for et repo: ingen previews, og kun hovedadressen (www eller ej). */
export function indexnow_hosts(hostnames: string[], prefer_www: (host: string) => boolean): string[] {
  return hostnames.filter((h) => !is_staging_domain(h) && h.startsWith("www.") === prefer_www(h));
}

/**
 * Kaldes af Prismic-webhooken efter et udgivelse: slår de udgivne dokumenter op
 * og sender deres adresser til IndexNow for hvert rigtigt domæne. Fejl logges
 * og stopper aldrig webhooken.
 */
export async function submit_published(repo: string, document_ids: string[]): Promise<void> {
  if (document_ids.length === 0) return;
  const s = await secret();
  if (!s) return;
  const ids = new Set(document_ids);
  const hostnames = await find_hostnames_by_repo(repo);
  const configs = new Map(await Promise.all(hostnames.map(async (h) => [h, await get_tenant_config(h)] as const)));
  const hosts = indexnow_hosts(hostnames, (h) => configs.get(h)?.prefer_www === true);

  for (const host of hosts) {
    const tenant = configs.get(host);
    if (!tenant) continue;
    try {
      // Frisk hentning: cachen er lige ryddet, men webhooken må ikke ramme en gammel kopi.
      const client = createTenantClient(tenant, { fetchOptions: { cache: "no-store" } });
      const pages = await client.getAllByType("page", {
        lang: "*",
        fetch: ["page.uid", "page.lang", "page.parent_page"],
      });
      const tree = build_tree_from_docs(pages);
      const urls = pages
        .filter((p) => p.uid && ids.has(p.id))
        .map((p) => `https://${host}${resolve_page_url(p.id, p.lang, tree, tenant)}`);
      if (urls.length === 0) continue;
      const key = await indexnow_key(host, s);
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: urls.slice(0, 10_000) }),
      });
      console.info(`[indexnow] ${host}: ${urls.length} adresser → ${res.status}`);
    } catch (error) {
      console.error(`[indexnow] ${host}`, error);
    }
  }
}
