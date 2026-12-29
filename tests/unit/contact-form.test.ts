import { expect, test } from "vitest";
import {
  readForm,
  subjectOf,
  whatsappLink,
  isPerson,
} from "../../src/features/contact-form";
import { createInquiry } from "../../src/features/inquiries";
import { localD1 } from "./local-d1";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const good = {
  about: "demo",
  name: " Example ",
  contact: "٠٧٥٠ ٠٠٠ ٠٠٠٠",
  company: "",
  message: "Hello",
  key: "a4c0a9a1-52cd-4c4c-8f8e-0d1c86f7a111",
};

test("a phone number in Arabic or Kurdish digits is accepted", () => {
  expect(readForm(form(good))).toMatchObject({
    errors: {},
    values: {
      about: "demo",
      name: "Example",
      phone: "0750 000 0000",
      email: null,
      company: null,
      message: "Hello",
    },
  });
  const persian = readForm(form({ ...good, contact: "۰۷۵۰۰۰۰۰۰۰۰" }));
  expect(persian.values.phone).toBe("07500000000");
});

test("an email address is recognised", () => {
  const { values, errors } = readForm(
    form({ ...good, contact: "a.b@example.com" }),
  );
  expect(errors).toEqual({});
  expect(values).toMatchObject({ phone: null, email: "a.b@example.com" });
});

test("missing and wrong answers are named", () => {
  expect(readForm(form({})).errors).toEqual({
    name: true,
    contact: true,
    message: true,
  });
  for (const contact of ["12", "a@b", "hello", "@", "123456 or a@b"]) {
    expect(readForm(form({ ...good, contact })).errors, contact).toEqual({
      contact: true,
    });
  }
  expect(readForm(form({ ...good, message: "x".repeat(5001) })).errors).toEqual(
    { message: true },
  );
  expect(readForm(form({ ...good, name: "x".repeat(121) })).errors).toEqual({
    name: true,
  });
});

test("an unknown subject becomes a general question", () => {
  expect(readForm(form({ ...good, about: "x" })).values.about).toBe("general");
});

test("the subject names what the visitor asked about", () => {
  expect(subjectOf("demo", "Test Product")).toBe("Product demo: Test Product");
  expect(subjectOf("product", "Test Product", "yearly")).toBe(
    "Product question: Test Product, yearly",
  );
  expect(subjectOf("general")).toBe("General question");
  expect(subjectOf("quotation", "x".repeat(300)).length).toBe(200);
});

test("the WhatsApp link opens a ready message", () => {
  expect(whatsappLink("+9647500000000", "Hello & more")).toBe(
    "https://wa.me/9647500000000?text=Hello%20%26%20more",
  );
});

test("the same form is saved once", async () => {
  const { db } = localD1();
  const { values } = readForm(form(good));
  const inquiry = { ...values, subject: "Demo", locale: "ckb", product: "g1" };
  expect(await createInquiry(db, inquiry)).toBe(true);
  expect(await createInquiry(db, inquiry)).toBe(false);
  const { results } = await db
    .prepare("SELECT kind, status, phone, product_group FROM rc_inquiries")
    .all();
  expect(results).toEqual([
    {
      kind: "demo",
      status: "new",
      phone: "0750 000 0000",
      product_group: "g1",
    },
  ]);
});

test("the person check asks Cloudflare and refuses on failure", async () => {
  const asked: string[] = [];
  const answer = (success: boolean) =>
    (async (url: string, init: RequestInit) => {
      asked.push(`${url} ${init.body}`);
      return Response.json({ success });
    }) as unknown as typeof fetch;
  expect(await isPerson("secret", "token", answer(true))).toBe(true);
  expect(await isPerson("secret", "token", answer(false))).toBe(false);
  expect(asked[0]).toContain("siteverify");
  expect(asked[0]).toContain("response=token");
  // Nothing to check: no question is sent.
  expect(await isPerson("secret", "", answer(true))).toBe(false);
  expect(asked).toHaveLength(2);
  const broken = (async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
  expect(await isPerson("secret", "token", broken)).toBe(false);
});
