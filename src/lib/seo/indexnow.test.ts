import { test } from "node:test";
import assert from "node:assert/strict";

import { handle_indexnow_key, indexnow_hosts, indexnow_key } from "./indexnow";

test("IndexNow-nøglen er fast pr. domæne og hemmelighed, 32 hex-tegn", async () => {
  const a = await indexnow_key("www.myplanio.com", "s1");
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(a, await indexnow_key("www.myplanio.com", "s1"));
  assert.notEqual(a, await indexnow_key("www.kunde.dk", "s1"));
  assert.notEqual(a, await indexnow_key("www.myplanio.com", "s2"));
});

test("kun rigtige domæner og kun hovedadressen får IndexNow", () => {
  const www = new Set(["www.myplanio.com", "myplanio.com"]);
  const hosts = indexnow_hosts(
    ["myplanio.nyvia.dk", "myplanio.com", "www.myplanio.com", "kunde.dk"],
    (h) => www.has(h),
  );
  assert.deepEqual(hosts, ["www.myplanio.com", "kunde.dk"]);
});

test("andre .txt-stier end nøglen giver 404 (også uden hemmelighed)", async () => {
  assert.equal((await handle_indexnow_key("/llms.txt", "www.myplanio.com")).status, 404);
  assert.equal((await handle_indexnow_key(`/${"a".repeat(32)}.txt`, "www.myplanio.com")).status, 404);
});
