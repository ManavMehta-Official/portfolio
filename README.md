# The Coast — Manav Mehta’s portfolio

A real-time WebGL portfolio inspired by the interaction pattern of Ming Shen Du’s island portfolio. The original scene geometry, scenery, water shader, boat, illustrations, and content here belong to this adaptation; it does not embed or reuse the reference site’s code, graphics, sound, or copy.

## Run and deploy

```sh
npm ci
npm run build
npm run preview
```

This is a dependency-light static site: Three.js, native ES modules and a Node build script. No application backend, API keys, or visitor accounts. Deploy the generated `dist/` directory. For Vercel use the Other framework preset, `npm run build`, and output directory `dist`. The `dist` folder bundled in the source ZIP can also be hosted as-is. The separate single-file HTML preview inlines the same site for offline viewing.

- **Sail immediately:** WASD or arrows to steer, Space to boost, drag the water or use touch controls.
- **Chart:** tap a named island, then the boat navigates to its dock. Steer at any point to take over.
- **Go ashore:** approach a dock manually and use Go ashore. Open the project card or step into its 3D room. Use the exhibit buttons for an accessible route to the same work.
- **Guided tour:** visit the first island, then use Next or Previous from a landing. The Projects panel has a link to the text portfolio, which works without JavaScript or WebGL.
- **Buoy run:** optional play mode. Sound starts off and uses local synthesized ambience when enabled. Reduced motion skips autopilot travel and disables animated water ripples and wake.

Project descriptions are based on Manav’s public GitHub, LinkedIn, and Dribbble materials. The built-in design previews are Manav’s public Dribbble work. Chess links use the handle he supplied; there are no live rating claims. GitHub/LinkedIn/Dribbble links are real external destinations, not required to explore the map.

## Search and link previews

The build generates a no-JavaScript portfolio at `/work/`, `robots.txt`, a sitemap, schema.org data, favicon assets, and social share metadata. The default canonical origin is `https://manavmehta.vercel.app`; set `PORTFOLIO_SITE_URL` if the primary domain moves. Preview builds remain noindex and use a same-preview share image when Vercel supplies the preview URL. The public domain should serve the sitemap after the production deployment goes live.

The social image is a 1200 × 630 render of the opening world. It lives at `assets/portfolio-share.jpg`.

## Vercel Web Analytics

Enable **Web Analytics** in the portfolio project's Vercel Analytics tab before deploying to production. Production builds include the deferred Vercel script on the interactive homepage and `/work/`; previews, local builds, and the portable HTML export do not send page views. There are no custom events. After launch, verify that `/_vercel/insights/script.js` loads and that a normal page visit appears in the [Analytics dashboard](https://vercel.com/manavmehtaofficials-projects/portfolio/analytics).
