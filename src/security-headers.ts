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

/** Adds security headers. The admin area sends its own content policy. */
export function addSecurityHeaders(
  headers: Headers,
  options: { policy: boolean; https: boolean },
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
  if (options.policy) headers.set("Content-Security-Policy", PUBLIC_POLICY);
}
