import type { Browser, Page } from "@playwright/test";

/** Opens a new browser that has a simulated fingerprint reader. */
export async function newVisitor(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const session = await page.context().newCDPSession(page);
  await session.send("WebAuthn.enable");
  await session.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return page;
}

/** Calls the admin interface as the person signed in to this browser. */
export async function api(
  page: Page,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = { "X-EmDash-Request": "1" },
) {
  return page.evaluate(
    async ({ method, path, body, headers }) => {
      const response = await fetch(`/_emdash/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const json: any = await response.json().catch(() => null);
      return { status: response.status, data: json?.data };
    },
    { method, path, body, headers },
  );
}
