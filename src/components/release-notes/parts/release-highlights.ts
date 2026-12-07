import type {
  RichTextField,
  RTListItemNode,
  RTParagraphNode,
} from "@prismicio/client";
import { text_as_rich_text } from "@/src/lib/prismic/fields";

/** Fra så mange nyheder får versionen højdepunkter. */
const MIN_ITEMS = 5;
const HIGHLIGHTS = 3;

export type ReleaseHighlight = { title: RichTextField; body: RichTextField };

/** "**Braindump:** Med den nye knap …" → titel "Braindump" + resten med formatering. */
function split_item(item: RTListItemNode): ReleaseHighlight {
  const lead = item.spans.find((s) => s.type === "strong" && s.start === 0);
  const title = lead ? item.text.slice(0, lead.end).replace(/:\s*$/, "").trim() : "";
  const offset = lead ? item.text.length - item.text.slice(lead.end).trimStart().length : 0;
  const body: RTParagraphNode = {
    type: "paragraph",
    text: item.text.slice(offset),
    direction: item.direction,
    spans: item.spans
      .filter((s) => s !== lead && s.end > offset)
      .map((s) => ({ ...s, start: Math.max(0, s.start - offset), end: s.end - offset })),
  };
  return {
    title: title ? text_as_rich_text(title, "heading4") : [],
    body: [body] as RichTextField,
  };
}

/**
 * Lange udgivelser: de første nyheder løftes ud som højdepunkter (redaktøren
 * skriver de vigtigste øverst), og afsnittet lige over listen ("Nyt i denne
 * version") udgår. `before` (fx en indledning) vises over højdepunkterne,
 * `after` under dem.
 */
export function split_highlights(notes: RichTextField): {
  before: RichTextField;
  highlights: ReleaseHighlight[];
  after: RichTextField;
} {
  const start = notes.findIndex((n) => n.type === "list-item");
  let end = start;
  while (start !== -1 && notes[end]?.type === "list-item") end++;
  if (end - start < MIN_ITEMS) return { before: [], highlights: [], after: notes };

  const label = notes[start - 1]?.type === "paragraph" ? 1 : 0;
  return {
    before: notes.slice(0, start - label) as RichTextField,
    highlights: (notes.slice(start, start + HIGHLIGHTS) as RTListItemNode[]).map(split_item),
    after: notes.slice(start + HIGHLIGHTS) as RichTextField,
  };
}
