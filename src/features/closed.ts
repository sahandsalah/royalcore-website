/**
 * Addresses of EmDash that this website does not use. The search and the
 * extra site maps would show visitors examples that the pages hide. The rest
 * connects outside programs to the admin area.
 */
const CLOSED = [
  /^\/_emdash\/api\/search(\/|$)/,
  /^\/sitemap-[^/]+\.xml$/,
  /^\/_emdash\/(api\/)?oauth(\/|$)/,
  /^(\/_emdash)?\/\.well-known\/oauth/,
];

/** True when a visitor who is not signed in must get "not found". */
export const isClosed = (path: string) =>
  CLOSED.some((pattern) => pattern.test(path));
