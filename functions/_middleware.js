// Edge middleware for the whole site.
// 1. The pre-generated source bundle asset is never served to direct
//    external requests — it is only reachable through the authenticated
//    /api/owner/action download (via the ASSETS binding). The same
//    applies to the /_reports/ source assets (owner Catalog Archive
//    reports): only reachable through the authenticated
//    /admin/reports/:name route (functions/admin/reports/[name].js).
// 2. Kill switch: when KV kill_switch === "true", every route except
//    /api/owner/* and /api/state responds 302 (never 301 — a permanent
//    redirect would be cached by browsers and become hard to reverse)
//    to the official site, with Cache-Control: no-store.
// If the KV binding is missing, the middleware fails open so a config
// mistake can never take the site down.
import {
  BUNDLE_FILE,
  OFFICIAL_SITE,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  SESSION_ABSOLUTE_MS,
  parseCookies,
  verifySession,
  signSession,
  cookieHeader,
} from "./api/owner/_shared.js";

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/" + BUNDLE_FILE) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  if (path.startsWith("/_reports/")) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const exempt =
    path.startsWith("/api/owner/") ||
    path === "/api/state" ||
    path === "/admin" ||
    path === "/admin.html" ||
    path === "/scripts/admin-client.js" ||
    path.startsWith("/_astro/") ||
    path.startsWith("/assets/brand/") ||
    path.startsWith("/assets/icons/");
  if (!exempt && env.PORTAL_STATE) {
    let kill = null;
    try {
      kill = await env.PORTAL_STATE.get("kill_switch");
    } catch {
      kill = null;
    }
    if (kill === "true") {
      return new Response(null, {
        status: 302,
        headers: { Location: OFFICIAL_SITE, "Cache-Control": "no-store" },
      });
    }
  }
  const res = await next();

  // Sliding renewal of the owner session (7-day idle window, 30-day
  // absolute cap from the original login): when a valid session token is
  // past half its life, re-issue a fresh one so the owner is never logged
  // out mid-visit. Fail-open — renewal must never break a request.
  if (
    env.OWNER_SESSION_SECRET &&
    (path.startsWith("/api/owner/") || path === "/admin" || path.startsWith("/admin/"))
  ) {
    try {
      const token = parseCookies(request)[SESSION_COOKIE];
      if (token) {
        const s = await verifySession(env.OWNER_SESSION_SECRET, token);
        if (s) {
          const now = Date.now();
          const iat = typeof s.iat === "number" ? s.iat : now;
          if (s.exp - now < SESSION_TTL_MS / 2 && now - iat < SESSION_ABSOLUTE_MS) {
            const fresh = await signSession(env.OWNER_SESSION_SECRET, {
              uid: s.uid,
              username: s.username,
              iat,
              exp: Math.min(now + SESSION_TTL_MS, iat + SESSION_ABSOLUTE_MS),
            });
            const out = new Response(res.body, res);
            out.headers.append(
              "Set-Cookie",
              cookieHeader(SESSION_COOKIE, fresh, { maxAge: SESSION_TTL_MS / 1000, path: "/" })
            );
            return out;
          }
        }
      }
    } catch {
      /* fail open */
    }
  }
  return res;
}
