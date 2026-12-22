import {timingSafeEqual} from "node:crypto";
import {storage, summarise} from "../server/pageviews.js";
import {render} from "../server/analytics-view.js";

const security = {
  "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow",
  "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff",
  "X-Frame-Options":"DENY", Vary:"Authorization",
  "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};

function authorised(header, password) {
  const match = /^Basic ([A-Za-z0-9+/=]{1,512})$/i.exec(header || "");
  if (!match) return false;
  const bytes = Buffer.from(match[1], "base64");
  const expected = Buffer.from("manav:" + password);
  return bytes.length === expected.length && timingSafeEqual(bytes, expected);
}

export function analytics({env = process.env, fetcher = fetch, now = () => new Date()} = {}) {
  return async request => {
    const send = (message, status, headers) => new Response(request.method === "HEAD" ? null : message, {
      status, headers:{...security, ...headers}
    });
    const password = env.ANALYTICS_PASSWORD || "";
    if (!["production","preview"].includes(env.VERCEL_ENV) || password.length < 24 || password.length > 128) {
      return send("Not found", 404);
    }
    if (!["GET","HEAD"].includes(request.method)) return send("Method not allowed", 405, {Allow:"GET, HEAD"});
    if (!authorised(request.headers.get("authorization"), password)) {
      return send("Sign in to see the portfolio analytics.", 401, {
        "WWW-Authenticate":'Basic realm="Portfolio analytics", charset="UTF-8"'
      });
    }
    if (request.method === "HEAD") return send(null, 200);
    try {
      const redis = storage(env, fetcher);
      if (!redis) return send("Page-view storage is not configured.", 503);
      const data = await redis("HGETALL");
      if (!Array.isArray(data) || data.length % 2 !== 0) throw new Error("Unexpected response");
      return send(render(summarise(data, now())), 200, {"Content-Type":"text/html; charset=utf-8"});
    } catch { return send("Page-view storage is temporarily unavailable.", 503); }
  };
}

export default {fetch:analytics()};
