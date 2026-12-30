import { defineMiddleware } from "astro:middleware";
import { recordRequest, explainUpload } from "./features/admin/requests";
import { isClosed } from "./features/closed";
import { personCheckKey } from "./features/environment";
import { LOCALE_COOKIE } from "./i18n/config";
import { decideRoute } from "./i18n/routing";
import { addSecurityHeaders } from "./security-headers";

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, request } = context;
  // A page passed the visitor on to /404 or /untranslated. The first round of
  // this code already decided the address and adds the headers.
  if (url.pathname === "/404" || url.pathname === "/untranslated") {
    if (context.originPathname !== url.pathname) return next();
  }
  const { user } = context.locals as { user?: object | null };
  if (!user && isClosed(url.pathname)) {
    return new Response("Not found", { status: 404 });
  }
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

  let response = await (route.type === "rewrite"
    ? next(route.path + url.search)
    : next());
  if (url.pathname.startsWith("/_emdash/api/")) {
    await recordRequest(context, response);
    response = explainUpload(context, response);
  }

  // Signed-in editors get the editing toolbar, which needs its own scripts.
  const isEditor = /astro-session=/.test(request.headers.get("Cookie") ?? "");
  addSecurityHeaders(response.headers, {
    policy: !import.meta.env.DEV && !url.pathname.startsWith("/_") && !isEditor,
    personCheck: Boolean(personCheckKey()),
    https: url.protocol === "https:",
  });
  return response;
});
