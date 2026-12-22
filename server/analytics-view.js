const number = new Intl.NumberFormat("en-IN");
const dateLabel = new Intl.DateTimeFormat("en-IN", {month:"short", day:"numeric", timeZone:"UTC"});
const label = date => dateLabel.format(new Date(date + "T00:00:00Z"));
const n = value => number.format(value);

export function render(stats) {
  const {daily, pages, lifetime} = stats;
  const max = Math.max(1, ...daily.map(day => day.views));
  const cards = [["Today", stats.today], ["Last 7 days", stats.week],
    ["Last 30 days", stats.month], ["Lifetime", lifetime]];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Portfolio analytics</title>
<style>
:root{color-scheme:light dark;--bg:#f6f7f7;--card:#fff;--ink:#171a20;--muted:#555f6b;--line:#dadfe5;--bar:#246b76;--bar-bg:#cde2e3}
@media(prefers-color-scheme:dark){:root{--bg:#171a20;--card:#20252d;--ink:#f3f5f8;--muted:#b4bec9;--line:#3f4855;--bar:#7ac6c4;--bar-bg:#394852}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{width:min(100% - 32px,880px);margin:clamp(28px,8vw,90px) auto}a{color:var(--bar);font-weight:600}
h1,h2,p{margin:0}h1{font-size:clamp(34px,6vw,56px);letter-spacing:-.045em;line-height:1.15;margin:8px 0}h2{font-size:20px}
p,.caption,dt,summary{color:var(--muted)}.caption{margin-top:3px;font-size:14px}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:24px 0 16px}
.cards div,section{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:clamp(14px,3vw,22px)}dd{margin:4px 0 0;font-weight:700;font-variant-numeric:tabular-nums;font-size:clamp(20px,4vw,34px);overflow-wrap:anywhere}
section+section{margin-top:16px}.chart{display:grid;grid-template-columns:repeat(30,minmax(0,1fr));gap:3px;align-items:end;height:120px;border-bottom:1px solid var(--line);margin:18px 0 8px}.bar{border-radius:3px 3px 0 0;height:max(2px,var(--height));background:var(--bar)}.bar.empty{background:var(--bar-bg)}.dates{display:flex;justify-content:space-between;color:var(--muted);font-size:13px}
details{margin-top:12px}summary{cursor:pointer}.rows{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.rows th,.rows td{font-weight:400;padding:8px 0;border-bottom:1px solid var(--line);text-align:left}.rows td{text-align:right;font-weight:650}.rows tbody tr:last-child>*{border:0}
footer{margin-top:16px;color:var(--muted);font-size:13px}@media(max-width:590px){.cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.chart{gap:2px}}
</style></head><body><main>
<a href="/">← Portfolio</a>
<h1>Page views</h1><p>Portfolio traffic at a glance · India Standard Time</p>
<dl class="cards">${cards.map(([name, value]) => `<div><dt>${name}</dt><dd>${n(value)}</dd></div>`).join("")}</dl>
<section aria-labelledby="trend"><h2 id="trend">Daily views</h2>
<p class="caption">${lifetime ? "Activity over the last 30 days, including today." : "No views recorded yet. The chart will fill in as visits come in."}</p>
<div class="chart" aria-hidden="true">${daily.map(day => `<span class="bar${day.views ? "" : " empty"}" style="--height:${Math.round(day.views/max*100)}%" title="${label(day.date)}: ${n(day.views)} views"></span>`).join("")}</div>
<div class="dates" aria-hidden="true"><span>${label(daily[0].date)}</span><span>${label(daily.at(-1).date)}</span></div>
<details><summary>View daily totals</summary><table class="rows" aria-label="Daily page views"><tbody>${[...daily].reverse().map(day => `<tr><th scope="row">${label(day.date)}</th><td>${n(day.views)}</td></tr>`).join("")}</tbody></table></details></section>
<section aria-labelledby="pages"><h2 id="pages">Views by page</h2><p class="caption">Lifetime totals</p><table class="rows" aria-label="Page views by page"><tbody>${pages.map(({path, views}) => `<tr><th scope="row">${path === "/" ? "Interactive portfolio" : "Text portfolio"}</th><td>${n(views)}</td></tr>`).join("")}</tbody></table></section>
<footer>Page loads, not unique visitors. Reloads count; in-world navigation does not. Totals start with this counter.</footer>
</main></body></html>`;
}
