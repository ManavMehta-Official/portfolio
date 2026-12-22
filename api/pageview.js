import {dayInIndia, paths, storage} from "../server/pageviews.js";

const reply = (status, headers) => new Response(null, {
  status, headers: {"Cache-Control":"no-store", ...headers}
});

export function pageview({env = process.env, fetcher = fetch, now = () => new Date()} = {}) {
  return async request => {
    if (env.VERCEL_ENV !== "production") return reply(404);
    if (request.method !== "POST") return reply(405, {Allow:"POST"});
    const origin = new URL(env.PORTFOLIO_SITE_URL || "https://manavmehta.vercel.app").origin;
    const headers = request.headers;
    const fetchSite = headers.get("sec-fetch-site");
    if (headers.get("origin") !== origin || new URL(request.url).origin !== origin ||
        (fetchSite && fetchSite !== "same-origin")) return reply(403);
    if (headers.get("sec-gpc") === "1" || headers.get("dnt") === "1") return reply(204);
    if (!/^text\/plain(?:;|$)/i.test(headers.get("content-type") || "")) return reply(415);
    if (Number(headers.get("content-length")) > 6) return reply(413);
    // Read at most a one-word route, including with chunked requests.
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    let path = "";
    try {
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        if (path.length + value.length > 6) {
          void reader.cancel().catch(() => {});
          return reply(413);
        }
        path += new TextDecoder().decode(value);
      }
    } catch { return reply(400); }
    if (!paths.includes(path)) return reply(400);
    try {
      const redis = storage(env, fetcher);
      if (!redis) return reply(503);
      await redis("HINCRBY", `${dayInIndia(now())}|${path}`, 1);
      return reply(204);
    } catch { return reply(503); }
  };
}

export default {fetch:pageview()};
