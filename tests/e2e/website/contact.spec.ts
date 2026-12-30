import { expect, test, type Page } from "@playwright/test";

// These tests share the limit of messages for one visitor, so they run one
// after the other and the test of the limit is the last.
test.describe.configure({ mode: "serial" });

async function fill(page: Page, contact = "٠٧٥٠ ١٢٣ ٤٥٦٧") {
  await page.locator("#name").fill("Example visitor");
  await page.locator("#contact").fill(contact);
  await page.locator("#message").fill("Example words");
}
const send = (page: Page) => page.locator("main button[type=submit]").click();

test("the form opens with the subject of the page before", async ({ page }) => {
  await page.goto("/ckb/products/test-product");
  await page.locator("main a[href*='about=demo']").first().click();
  await expect(page.locator("#about")).toHaveValue("demo");
  await expect(page.locator("main form")).toContainText("بەرهەمی تاقیکاری");
});

test("mistakes are explained beside the field, and nothing is lost", async ({
  page,
}) => {
  await page.goto("/ar/contact?about=quotation");
  await fill(page, "123");
  await page.locator("#name").fill("");
  await send(page);
  await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#name")).toBeFocused();
  await expect(page.locator("#contact-error")).toBeVisible();
  await expect(page.locator("#message-error")).toHaveCount(0);
  await expect(page.locator("#contact")).toHaveValue("123");
  await expect(page.locator("#message")).toHaveValue("Example words");
  await expect(page.locator("#about")).toHaveValue("quotation");
});

test("another website cannot send the form", async ({ request }) => {
  const response = await request.post("/en/contact", {
    headers: { Origin: "https://other.example" },
    form: { name: "x", contact: "07500000000", message: "x" },
  });
  expect(response.status()).toBe(403);
});

test("an unknown item or subject does no harm", async ({ page }) => {
  await page.goto("/en/contact?about=<b>&item=../x&plan='");
  await expect(page.locator("#about")).toHaveValue("general");
  await page.goto("/en/contact?item=nothing-like-this");
  await expect(page.locator("main form strong")).toHaveCount(0);
});

test("a program that fills in the hidden field is ignored", async ({
  request,
  baseURL,
}) => {
  const response = await request.post("/en/contact", {
    headers: { Origin: baseURL! },
    form: {
      name: "Robot",
      contact: "07500000000",
      message: "Robot words",
      website: "https://spam.example",
    },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(303);
});

test("the website works without scripts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/contact?about=demo&item=test-product");
  await expect(page.locator("select")).toHaveValue("demo");
  await page.getByLabel("Your name").fill("No scripts");
  await page.getByLabel(/phone/i).fill("0750 000 0009");
  await page.getByLabel(/message/i).fill("Example words");
  await page.locator("main button[type=submit]").click();
  await expect(page).toHaveURL(/\/en\/contact\?sent$/);
  await expect(page.getByRole("status")).toContainText("was sent");
  await context.close();
});

test("a visitor who sends too much is asked to wait", async ({ page }) => {
  let limited = false;
  for (let count = 0; count < 8 && !limited; count += 1) {
    await page.goto("/en/contact");
    await fill(page);
    await send(page);
    await page.waitForLoadState();
    limited = await page.getByText("several messages").isVisible();
  }
  expect(limited).toBe(true);
  await expect(page.locator("#message")).toHaveValue("Example words");
});

test("damaged and very large forms are refused", async ({
  request,
  baseURL,
}) => {
  const send = async (type: string, data: string) =>
    (
      await request.post("/en/contact", {
        headers: { Origin: baseURL!, "Content-Type": type },
        data,
      })
    ).status();
  expect(await send("application/json", "{}")).toBe(400);
  expect(await send("multipart/form-data; boundary=x", "damaged")).toBe(400);
  const large = `name=a&message=${"x".repeat(200_000)}`;
  expect(await send("application/x-www-form-urlencoded", large)).toBe(413);
});
