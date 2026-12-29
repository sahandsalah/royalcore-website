import { readFileSync } from "node:fs";

interface Item {
  slug: string;
  locale: string;
  data: Record<string, unknown>;
}

export function readContentFile(): { content: Record<string, Item[]> } {
  const file = new URL("../../seed/content.json", import.meta.url);
  return JSON.parse(readFileSync(file, "utf8"));
}
