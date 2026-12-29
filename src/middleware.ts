import { defineMiddleware } from "astro:middleware";
import { LOCALE_COOKIE } from "./i18n/config";
import { decideRoute } from "./i18n/routing";
import { addSecurityHeaders } from "./security-headers";

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, request } = context;
  const route = decideRoute(url.pathname, cookies.get(LOCALE_COOKIE)?.value);

  if (route.type === "redirect") {
    return new Response(null, {
      status: route.status,
      headers: {
        Location: route.path + url.search,
        "Cache-Control": "no-store",
      },
    });
  }

  const response = await (route.type === "rewrite"
    ? next(route.path + url.search)
    : next());

  // Signed-in editors get the editing toolbar, which needs its own scripts.
  const isEditor = /astro-session=/.test(request.headers.get("Cookie") ?? "");
  addSecurityHeaders(response.headers, {
    policy: !import.meta.env.DEV && !url.pathname.startsWith("/_") && !isEditor,
    https: url.protocol === "https:",
  });
  return response;
});
