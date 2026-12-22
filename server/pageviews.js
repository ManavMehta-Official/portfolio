export const paths = ["/", "/work/"];
const dateParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
});

export function dayInIndia(date) {
  const {year, month, day} = Object.fromEntries(dateParts.formatToParts(date)
    .map(({type, value}) => [type, value]));
  return `${year}-${month}-${day}`;
}

export function daysEnding(today, count) {
  const end = new Date(today + "T00:00:00Z");
  return Array.from({length:count}, (_, i) => {
    const date = new Date(end);
    date.setUTCDate(date.getUTCDate() - (count - 1 - i));
    return date.toISOString().slice(0, 10);
  });
}

export function summarise(entries, now) {
  const today = dayInIndia(now);
  const counts = new Map();
  const totals = [0, 0];
  for (let i = 0; i + 1 < entries.length; i += 2) {
    const field = String(entries[i]);
    const day = field.slice(0, 10);
    const page = paths.indexOf(field.slice(11));
    const value = Number(entries[i + 1]);
    if (field[10] !== "|" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      day > today || page < 0 || !Number.isSafeInteger(value) || value < 0) continue;
    totals[page] += value;
    counts.set(day, (counts.get(day) ?? 0) + value);
  }
  const daily = daysEnding(today, 30).map(date => ({date, views: counts.get(date) ?? 0}));
  const sum = rows => rows.reduce((total, row) => total + row.views, 0);
  return {
    today: daily.at(-1).views,
    week: sum(daily.slice(-7)),
    month: sum(daily),
    lifetime: totals[0] + totals[1],
    pages: paths.map((path, i) => ({path, views: totals[i]})),
    daily
  };
}

export function storage(env, fetcher = fetch) {
  const {UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token} = env;
  if (!url || !token) return null;
  const target = new URL(url);
  if (target.protocol !== "https:" || !target.hostname.endsWith(".upstash.io") ||
      target.username || target.password || target.pathname !== "/" || target.search || target.hash) {
    throw new Error("Invalid Redis endpoint");
  }
  const key = "manav-portfolio:pageviews:v1";
  return async (command, ...args) => {
    const response = await fetcher(target.origin, {
      method:"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(2500),
      headers:{Authorization:`Bearer ${token}`, "Content-Type":"application/json"},
      body:JSON.stringify([command, key, ...args])
    });
    if (!response.ok) throw new Error("Counter unavailable");
    const data = await response.json();
    if (data.error || !("result" in data)) throw new Error("Counter unavailable");
    return data.result;
  };
}
