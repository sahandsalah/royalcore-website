import { expect, test } from "vitest";
import { addSecurityHeaders } from "../../src/security-headers";

const policy = (personCheck: boolean) => {
  const headers = new Headers();
  addSecurityHeaders(headers, { policy: true, https: true, personCheck });
  return headers.get("Content-Security-Policy")!;
};

test("only the person check may load a script from another address", () => {
  expect(policy(false)).toContain("script-src 'self';");
  expect(policy(false)).not.toContain("https:");
  expect(policy(true)).toContain(
    "script-src 'self' https://challenges.cloudflare.com;",
  );
  expect(policy(true)).toContain("frame-src https://challenges.cloudflare.com");
});
