import { describe, expect, it } from "vitest";
import { localePath, splitPath } from "../../src/i18n/config";
import { decideRoute } from "../../src/i18n/routing";
import { WORDS } from "../../src/i18n/ui";

describe("decideRoute", () => {
  it.each([
    ["/", undefined, "/en/", 302],
    ["/", "ckb", "/ckb/", 302],
    ["/", "fr", "/en/", 302],
    ["/contact", "ar", "/en/contact", 301],
    ["//evil.example/x", undefined, "/en/evil.example/x", 301],
  ])("%s with choice %s goes to %s", (path, chosen, target, status) => {
    expect(decideRoute(path, chosen)).toEqual({
      type: "redirect",
      path: target,
      status,
    });
  });

  it("serves English addresses from the pages without a prefix", () => {
    expect(decideRoute("/en")).toEqual({ type: "rewrite", path: "/" });
    expect(decideRoute("/en/a/b")).toEqual({ type: "rewrite", path: "/a/b" });
  });

  it.each(["/ar/", "/ckb/about", "/_emdash/admin", "/robots.txt"])(
    "leaves %s alone",
    (path) => expect(decideRoute(path)).toEqual({ type: "next" }),
  );
});

it("keeps the page when the language changes", () => {
  const { path } = splitPath("/ar/products/test");
  expect(localePath("ckb", path)).toBe("/ckb/products/test");
});

it("does not mistake a word for a language", () => {
  expect(splitPath("/arabic").locale).toBeNull();
});

it("has every fixed word in every language", () => {
  for (const words of Object.values(WORDS)) {
    for (const word of Object.values(words)) expect(word.trim()).not.toBe("");
  }
});
