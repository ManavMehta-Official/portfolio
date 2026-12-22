// One count per visible document load; no identifiers, URL parameters, or referrers.
(() => {
  const path = {"/":"/", "/work":"/work/", "/work/":"/work/"}[location.pathname];
  if (!path || navigator.globalPrivacyControl || navigator.doNotTrack === "1" || navigator.webdriver) return;

  function count() {
    if (document.visibilityState !== "visible" || document.prerendering) return;
    document.removeEventListener("visibilitychange", count);
    document.removeEventListener("prerenderingchange", count);
    fetch("/api/pageview", {
      method: "POST", body: path, keepalive: true, credentials: "omit", referrerPolicy: "no-referrer"
    }).catch(() => {}); // A count must never block the portfolio.
  }
  document.addEventListener("visibilitychange", count);
  document.addEventListener("prerenderingchange", count);
  count();
})();
