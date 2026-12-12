import { test } from "node:test";
import assert from "node:assert/strict";
import { qr_target, qr_url } from "./qr";

const APPLE = "https://apps.apple.com/dk/app/min-planio/id6744327407";
const GOOGLE = "https://play.google.com/store/apps/details?id=com.planio";

test("qr_url: butikslinks går via sitets domæne, andre links er uændrede", () => {
  assert.equal(qr_url("www.myplanio.com", APPLE), "https://www.myplanio.com/qr/apps.apple.com/dk/app/min-planio/id6744327407");
  assert.equal(qr_url("www.myplanio.com", GOOGLE), "https://www.myplanio.com/qr/play.google.com/store/apps/details?id=com.planio");
  assert.equal(qr_url("www.myplanio.com", "https://example.com/x"), "https://example.com/x");
  assert.equal(qr_url("www.myplanio.com", "ikke en url"), "ikke en url");
});

test("qr_target: rundtur tilbage til butikken", () => {
  for (const store of [APPLE, GOOGLE]) {
    const u = new URL(qr_url("www.myplanio.com", store));
    assert.equal(qr_target(u.pathname, u.search)?.href, store);
  }
});

test("qr_target: kun kendte butikker, ingen omveje", () => {
  assert.equal(qr_target("/qr/evil.com/x", ""), null);
  assert.equal(qr_target("/qr/apps.apple.com@evil.com/x", ""), null);
  assert.equal(qr_target("/qr/apps.apple.com.evil.com/x", ""), null);
  assert.equal(qr_target("/kontakt", ""), null);
  assert.equal(qr_target("/qr/", ""), null);
});
