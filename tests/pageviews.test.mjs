import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFile} from "node:fs/promises";
import {pageview} from "../api/pageview.js";
import {analytics} from "../api/analytics.js";
import {dayInIndia, summarise} from "../server/pageviews.js";

const origin = "https://manavmehta.vercel.app";
const env = {
  VERCEL_ENV:"production", UPSTASH_REDIS_REST_URL:"https://test.upstash.io",
  UPSTASH_REDIS_REST_TOKEN:"test-token", ANALYTICS_PASSWORD:"local-test-only-long-password"
};
const now = () => new Date("2026-12-21T18:45:00Z");
const auth = "Basic " + Buffer.from("manav:" + env.ANALYTICS_PASSWORD).toString("base64");
const req = (path = "/", headers = {}) => new Request(origin + "/api/pageview", {
  method:"POST", body:path, headers:{origin, "sec-fetch-site":"same-origin", ...headers}
});

function fakeRedis() {
  const cells = new Map();
  const calls = [];
  return {cells, calls, fetcher:async (url, options) => {
    assert.equal(url, "https://test.upstash.io");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.equal(options.redirect, "error");
    const [command, key, field, amount] = JSON.parse(options.body);
    assert.equal(key, "manav-portfolio:pageviews:v1");
    calls.push(command);
    if (command === "HINCRBY") {
      cells.set(field, (cells.get(field) || 0) + amount);
      return Response.json({result:cells.get(field)});
    }
    assert.equal(command, "HGETALL");
    return Response.json({result:[...cells].flat()});
  }};
}

test("IST midnight, rolling date ranges, and lifetime totals", () => {
  assert.equal(dayInIndia(new Date("2026-12-21T18:29:59Z")), "2026-12-21");
  assert.equal(dayInIndia(now()), "2026-12-22");
  const stats = summarise([
    "2026-12-22|/", "2", "2026-12-22|/work/", "1", "2026-12-16|/", "3",
    "2026-12-15|/work/", "4", "2026-11-23|/", "5", "2026-11-22|/", "6",
    "2026-12-23|/", "9", "2026-12-20|/analytics", "10"
  ], now());
  assert.deepEqual([stats.today, stats.week, stats.month, stats.lifetime], [3,6,15,21]);
  assert.equal(stats.daily.length, 30);
  assert.deepEqual(stats.pages.map(page => page.views), [16,5]);
});

test("concurrent public page loads use atomic increments and dashboard requires credentials", async () => {
  const db = fakeRedis();
  const hit = pageview({env, fetcher:db.fetcher, now});
  const show = analytics({env, fetcher:db.fetcher, now});
  let r = await show(new Request(origin + "/analytics"));
  assert.equal(r.status, 401);
  assert.equal(db.calls.length, 0);
  assert.match(r.headers.get("cache-control"), /no-store/);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  r = await show(new Request(origin + "/analytics", {headers:{authorization:"Basic eDp5"}}));
  assert.equal(r.status, 401);
  assert.equal(db.calls.length, 0);

  const writes = await Promise.all([hit(req()), hit(req()), hit(req("/work/"))]);
  assert.deepEqual(writes.map(resp => resp.status), [204,204,204]);
  assert.deepEqual([...db.cells], [["2026-12-22|/",2],["2026-12-22|/work/",1]]);
  r = await show(new Request(origin + "/analytics", {headers:{authorization:auth}}));
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Today<\/dt><dd>3/);
  assert.match(html, /Last 7 days<\/dt><dd>3/);
  assert.match(html, /Last 30 days<\/dt><dd>3/);
  assert.match(html, /Lifetime<\/dt><dd>3/);
  assert.match(html, /Interactive portfolio<\/th><td>2/);
  assert.doesNotMatch(html, /test-token|local-test-only-long-password|<script|_vercel\/insights/);
});

test("ignores preview, privacy signals, invalid methods, routes and foreign origins", async () => {
  const db = fakeRedis();
  const hit = pageview({env, fetcher:db.fetcher, now});
  assert.equal((await pageview({env:{...env, VERCEL_ENV:"preview"}, fetcher:db.fetcher})(req())).status,404);
  assert.equal((await hit(req("/", {"sec-gpc":"1"}))).status,204);
  assert.equal((await hit(req("/", {dnt:"1"}))).status,204);
  assert.equal((await hit(req("/", {origin:"https://different.example"}))).status,403);
  assert.equal((await hit(req("/", {"sec-fetch-site":"cross-site"}))).status,403);
  assert.equal((await hit(req("/fake"))).status,400);
  assert.equal((await hit(req("/analytics"))).status,413);
  assert.equal((await hit(new Request(origin + "/api/pageview"))).status,405);
  assert.equal(db.calls.length,0);
});

test("missing configuration and storage failure do not leak data or display fake zeroes", async () => {
  const u = new Request(origin + "/analytics", {headers:{authorization:auth}});
  assert.equal((await analytics({env:{}})(u)).status,404);
  assert.equal((await analytics({env:{...env, UPSTASH_REDIS_REST_TOKEN:""}})(u)).status,503);
  assert.equal((await analytics({env, fetcher:async()=>{throw new Error("network")}})(u)).status,503);
  assert.equal((await pageview({env:{...env, UPSTASH_REDIS_REST_TOKEN:""}})(req())).status,503);
  assert.equal((await pageview({env, fetcher:async()=>{throw new Error("network")}})(req())).status,503);
});

test("visible page reports once and never sends tracking context", async () => {
  const source = await readFile(new URL("../pageviews.js", import.meta.url),"utf8");
  const calls = [];
  const doc = new EventTarget();
  doc.visibilityState = "hidden";
  const context = {
    location:{pathname:"/work", search:"?private=1", hash:"#deccan"}, document:doc, navigator:{},
    fetch:async (...args) => { calls.push(args); }
  };
  vm.runInNewContext(source, context);
  assert.equal(calls.length,0);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],"/api/pageview");
  assert.equal(calls[0][1].body,"/work/");
  assert.equal(calls[0][1].referrerPolicy,"no-referrer");
  assert.equal(calls[0][1].credentials,"omit");
  for (const navigator of [{globalPrivacyControl:true},{doNotTrack:"1"},{webdriver:true}]) {
    vm.runInNewContext(source,{...context,navigator});
  }
  assert.equal(calls.length,1);
});
