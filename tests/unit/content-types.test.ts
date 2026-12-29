import { validateSeed } from "emdash/seed";
import { expect, it } from "vitest";
import seed from "../../seed/seed.json";

const fields = (slug: string) =>
  seed.collections.find((item) => item.slug === slug)!.fields;

it("is a valid EmDash setup file", () => {
  expect(validateSeed(seed)).toMatchObject({ valid: true, errors: [] });
});

it("can mark every kind of content as a placeholder", () => {
  for (const { slug } of seed.collections) {
    expect(fields(slug).map((field) => field.slug)).toContain("is_placeholder");
  }
});

it("shares prices and status between the languages", () => {
  for (const slug of ["price_plans", "product_status"]) {
    const field = fields("products").find((item) => item.slug === slug);
    expect(field).toMatchObject({ translatable: false });
  }
});
