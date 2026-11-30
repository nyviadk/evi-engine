#!/usr/bin/env node
// Henter X4BNet's vedligeholdte liste over datacenter-/hosting-ASN'er og skriver
// den til src/lib/analytics/datacenter-asns.ts, som Evi Stats filtrerer på
// sammen med vores egne fund (DATACENTER_ASNS i query.ts).
//
// Brug: npm run evi:update-asns   (commit filen bagefter og deploy)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SOURCE = "https://raw.githubusercontent.com/X4BNet/lists_vpn/main/input/datacenter/ASN.txt";
const OUT = fileURLToPath(new URL("../src/lib/analytics/datacenter-asns.ts", import.meta.url));

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`Kunne ikke hente listen: HTTP ${res.status}`);
const text = await res.text();

const asns = new Set();
for (const line of text.split("\n")) {
  // "-AS12360 # …" er undtagelser (fx boligudbydere), ikke datacentre.
  const m = line.trim().match(/^AS(\d+)\b/);
  if (m) asns.add(m[1]);
}
if (asns.size < 100) throw new Error(`Listen ser forkert ud: kun ${asns.size} ASN'er`);

const sorted = [...asns].sort((a, b) => Number(a) - Number(b));
const today = new Date().toISOString().slice(0, 10);
const body = `// GENERERET af scripts/update-datacenter-asns.mjs (${today}) — rediger ikke i hånden.
// Kilde: ${SOURCE}
// X4BNet/lists_vpn, MIT License, Copyright (c) 2026 X4B (Mathew Heard).
// Permission is hereby granted, free of charge, to any person obtaining a copy of
// this software and associated documentation files, to deal in the Software
// without restriction, subject to including this copyright notice.

export const LISTED_DATACENTER_ASNS: readonly string[] = [
${sorted.map((a) => `  "${a}",`).join("\n")}
];
`;
writeFileSync(OUT, body);
console.info(`${sorted.length} ASN'er skrevet til ${OUT}`);
