const PUBLIC_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

/** Checks that a person sends the contact form. Off until its keys are set. */
const TURNSTILE = "https://challenges.cloudflare.com";

/** Adds security headers. The admin area sends its own content policy. */
export function addSecurityHeaders(
  headers: Headers,
  options: { policy: boolean; https: boolean; personCheck?: boolean },
): void {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  if (options.https) {
    headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  if (options.policy) {
    headers.set(
      "Content-Security-Policy",
      options.personCheck
        ? `${PUBLIC_POLICY.replace("script-src 'self'", `script-src 'self' ${TURNSTILE}`)}; frame-src ${TURNSTILE}`
        : PUBLIC_POLICY,
    );
  }
}
