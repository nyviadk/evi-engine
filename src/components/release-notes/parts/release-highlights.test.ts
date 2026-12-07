import { test } from "node:test";
import assert from "node:assert/strict";
import type { RichTextField } from "@prismicio/client";
import { split_highlights } from "./release-highlights";

const p = (text: string, bold = false) => ({ type: "paragraph", text, direction: "ltr", spans: bold ? [{ type: "strong", start: 0, end: text.length }] : [] });
const li = (lead: string, rest: string) => {
  const text = `${lead}: ${rest}`;
  return { type: "list-item", text, direction: "ltr", spans: [{ type: "strong", start: 0, end: lead.length + 1 }, { type: "em", start: lead.length + 2, end: lead.length + 5 }] };
};
const notes = (n: number) => [p("Nyt i denne version:", true), ...Array.from({ length: n }, (_, i) => li(`Punkt ${i}`, "tekst her")), p("Vi har også rettet følgende fejl:", true), li("Fejl", "rettet")] as unknown as RichTextField;

test("færre end 5 nyheder: uændret", () => {
  const field = notes(4);
  assert.deepEqual(split_highlights(field), { before: [], highlights: [], after: field });
});

const text = (node: unknown): string => (node as { text: string }).text;

test("5+ nyheder: 3 højdepunkter, overskriften udgår, resten bevares", () => {
  const { before, highlights, after } = split_highlights(notes(6));
  assert.deepEqual(before, []);
  assert.equal(highlights.length, 3);
  const [first] = highlights;
  assert.ok(first);
  assert.equal(text(first.title[0]), "Punkt 0");
  assert.equal(first.title[0]?.type, "heading4");
  assert.equal(text(first.body[0]), "tekst her");
  assert.deepEqual((first.body[0] as { spans: unknown }).spans, [{ type: "em", start: 0, end: 3 }]);
  assert.deepEqual(after.map(text), ["Punkt 3: tekst her", "Punkt 4: tekst her", "Punkt 5: tekst her", "Vi har også rettet følgende fejl:", "Fejl: rettet"]);
});

test("indledning over listen bevares over højdepunkterne; overskrift uden fed udgår også", () => {
  const field = [p("Bemærk: intern version."), p("Nyt i denne version"), ...(notes(5) as unknown[]).slice(1, 6)] as unknown as RichTextField;
  const { before, highlights, after } = split_highlights(field);
  assert.deepEqual(before.map(text), ["Bemærk: intern version."]);
  assert.equal(highlights.length, 3);
  assert.deepEqual(after.map(text), ["Punkt 3: tekst her", "Punkt 4: tekst her"]);
});

test("punkt uden fed indledning: ingen titel, hele teksten som brødtekst", () => {
  const field = Array.from({ length: 5 }, () => ({ type: "list-item", text: "Bare tekst", direction: "ltr", spans: [] })) as unknown as RichTextField;
  const [first] = split_highlights(field).highlights;
  assert.ok(first);
  assert.deepEqual(first.title, []);
  assert.equal(text(first.body[0]), "Bare tekst");
});
