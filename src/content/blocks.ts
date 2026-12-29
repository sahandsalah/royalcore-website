import type { PortableTextBlock } from "emdash";

/** Takes out the first paragraph, which the page shows in large letters. */
export function splitIntro(
  blocks: readonly PortableTextBlock[] | null | undefined,
): { intro: PortableTextBlock[] | null; rest: PortableTextBlock[] } {
  const [first, ...rest] = blocks ?? [];
  if (!first) return { intro: null, rest: [] };
  const { style = "normal", listItem } = first as {
    style?: string;
    listItem?: string;
  };
  return first._type === "block" && style === "normal" && !listItem
    ? { intro: [first], rest }
    : { intro: null, rest: [first, ...rest] };
}
