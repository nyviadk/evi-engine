import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { sync_tenants_for_repo } from "@/src/lib/kv/sync";
import { submit_published } from "@/src/lib/seo/indexnow";

/**
 * Konstant-tids sammenligning af to strings via crypto.subtle.timingSafeEqual.
 * Standard `!==` afslører længden og første forskellige byte via timing —
 * en angriber kan brute-force kodeordet tegn for tegn. Vi sammenligner altid
 * buffers af samme længde og maskerer længdeforskellen via XOR.
 */
async function timing_safe_equal(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const a_bytes = encoder.encode(a);
  const b_bytes = encoder.encode(b);

  // Hvis længderne er forskellige, sammenlign stadig mod en buffer af samme
  // længde (men markér som mismatch). Forhindrer timing-læk af længden.
  const len = Math.max(a_bytes.length, b_bytes.length);
  const a_pad = new Uint8Array(len);
  const b_pad = new Uint8Array(len);
  a_pad.set(a_bytes);
  b_pad.set(b_bytes);

  let diff = a_bytes.length ^ b_bytes.length;
  for (let i = 0; i < len; i++) {
    diff |= (a_pad[i] ?? 0) ^ (b_pad[i] ?? 0);
  }
  return diff === 0;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.text();
    // Prismic webhook payloads er typisk 1-5KB. 100KB er rigelig headroom.
    // Beskytter mod OOM-DoS hvis nogen med lækket secret sender kæmpe body.
    if (body.length > 100_000) {
      return new NextResponse("Payload too large", { status: 413 });
    }
    let json_data: { domain?: unknown; secret?: unknown; documents?: unknown };
    try {
      json_data = JSON.parse(body);
    } catch {
      return new NextResponse("Invalid JSON", { status: 400 });
    }

    // Prismic sender altid deres repo-navn i 'domain'-feltet.
    const prismic_repo = json_data.domain;
    const prismic_secret = json_data.secret;

    const expected_secret = process.env.PRISMIC_WEBHOOK_SECRET;

    if (
      !expected_secret ||
      typeof prismic_secret !== "string" ||
      !(await timing_safe_equal(prismic_secret, expected_secret))
    ) {
      return new NextResponse("Ugyldigt kodeord", { status: 401 });
    }

    if (typeof prismic_repo !== "string" || prismic_repo.length === 0) {
      return new NextResponse("Mangler repo-navn", { status: 400 });
    }

    // Hash-compare i sync skipper no-op writes.
    const sync_summary = await sync_tenants_for_repo(prismic_repo);

    // Delt tag på tværs af alle hostnames med samme repo — staging + prod
    // invalideres samlet. `{ expire: 0 }` = immediate: næste request bliver
    // blocking cache-miss og henter fresh content.
    revalidateTag(`prismic-${prismic_repo}`, { expire: 0 });

    // IndexNow: de udgivne dokumenters adresser til søgemaskinerne. Fejler
    // aldrig webhooken (submit_published fanger og logger selv).
    const documents = Array.isArray(json_data.documents)
      ? json_data.documents.filter((d): d is string => typeof d === "string")
      : [];
    await submit_published(prismic_repo, documents);

    return NextResponse.json({
      revalidated: true,
      repo_cleared: prismic_repo,
      sync: sync_summary,
      time: Date.now(),
    });
  } catch (error) {
    console.error("[revalidate] error", error);
    return new NextResponse("Serverfejl", { status: 500 });
  }
}

export function GET(): NextResponse {
  return new NextResponse("Method Not Allowed", { status: 405 });
}
