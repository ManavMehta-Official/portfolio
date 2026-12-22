# The Coast — Manav Mehta’s portfolio

A real-time WebGL portfolio inspired by the interaction pattern of Ming Shen Du’s island portfolio. The original scene geometry, scenery, water shader, boat, illustrations, and content here belong to this adaptation; it does not embed or reuse the reference site’s code, graphics, sound, or copy.

## Run and deploy

```sh
npm ci
npm run build
npm run preview
```

This is a dependency-light static site: Three.js, native ES modules and a Node build script. The public portfolio works without visitor accounts or a backend. The optional private page-view dashboard uses separate server functions. Deploy the generated `dist/` directory for static-only hosting. For Vercel use the Other framework preset, `npm run build`, and output directory `dist`. The `dist` folder bundled in the source ZIP can also be hosted as-is. The separate single-file HTML preview inlines the same site for offline viewing.

- **Sail immediately:** WASD or arrows to steer, Space to boost, drag the water or use touch controls.
- **Chart:** tap a named island, then the boat navigates to its dock. Steer at any point to take over.
- **Go ashore:** approach a dock manually and use Go ashore. Open the project card or step into its 3D room. Use the exhibit buttons for an accessible route to the same work.
- **Guided tour:** visit the first island, then use Next or Previous from a landing. The Projects panel has a link to the text portfolio, which works without JavaScript or WebGL.
- **Buoy run:** optional play mode. Sound starts off and uses local synthesized ambience when enabled. Reduced motion skips autopilot travel and disables animated water ripples and wake.

Project descriptions are based on Manav’s public GitHub, LinkedIn, and Dribbble materials. The built-in design previews are Manav’s public Dribbble work. Chess links use the handle he supplied; there are no live rating claims. GitHub/LinkedIn/Dribbble links are real external destinations, not required to explore the map.

## Search and link previews

The build generates a no-JavaScript portfolio at `/work/`, `robots.txt`, a sitemap, schema.org data, favicon assets, and social share metadata. The default canonical origin is `https://manavmehta.vercel.app`; set `PORTFOLIO_SITE_URL` if the primary domain moves. Preview builds remain noindex and use a same-preview share image when Vercel supplies the preview URL. The public domain should serve the sitemap after the production deployment goes live.

The social image is a 1200 × 630 render of the opening world. It lives at `assets/portfolio-share.jpg`.

## Private page-view analytics

The site uses a first-party, cookieless counter rather than Vercel Web Analytics.
The only records in Redis are aggregate counts by day (India Standard Time) and page
(`/` or `/work/`). Application-level analytics does not store IP addresses, referrers,
user agents, query strings, or IDs. It honours GPC and DNT where available.
Page views are visible browser page loads, not unique visitors; reloads count,
and opening projects within the same page doesn't. Some JavaScript-capable bots
may still count. Preview and portable visits are not collected.

### Enable it on the existing host

1. Create a dedicated [Upstash Redis database](https://upstash.com/docs/redis/overall/getstarted)
   and copy its REST URL and standard REST token from **Connect → REST**.
2. In the portfolio project's Vercel **Settings → Environment Variables**, add
   `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `ANALYTICS_PASSWORD`
   to **Production**. Generate a random password of 24–128 characters in your
   password manager (do not put it in Git or send it in chat). The username is `manav`.
   For a read-only preview of the dashboard, use a separate Redis database and
   different password scoped to Preview; preview deployments never record views.
3. Redeploy. Visit the canonical portfolio normally, then open `/analytics`
   and sign in. It shows today, rolling 7 and 30 days (both include today), and
   lifetime from when the new counter starts. Past Vercel counts are not migrated.
   Without credentials, the page does not expose counts or get listed in search.
4. Disable the old **Web Analytics** toggle in Vercel. This code already removes
   its browser script. The portfolio can remain on Vercel; only the tracker changes.

If changing the primary domain, set `PORTFOLIO_SITE_URL` to its full HTTPS origin
in the production environment. The endpoint rejects collection from other origins.
This is a lightweight counter, not abuse-proof traffic measurement. If a
launch draws unusual automated traffic, monitor the Redis quota and consider
rate limiting at the hosting layer.

Run the focused tests with `node --test tests/seo.test.mjs tests/pageviews.test.mjs`.
