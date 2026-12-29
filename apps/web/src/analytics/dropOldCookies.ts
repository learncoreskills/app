/** 099 US3: what the removed Google tags and consent message left in a returning visitor's browser. */
const OLD_COOKIE = /^(_ga|_gid$|_gat|_gcl|FCCDCF$|FCNEC$|__gads$|__gpi$|__eoi$)/;
const OLD_STORAGE = /^(google_|_gcl)/;

export function dropOldCookies(host: string = window.location.hostname): void {
  // Google set these on the parent domain, so expire them there as well as on the host itself.
  const parts = host.split(".");
  const domains = ["", ...parts.slice(0, -1).map((_, i) => `; domain=.${parts.slice(i).join(".")}`)];
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0]!.trim();
    if (!OLD_COOKIE.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
  try {
    for (const key of Object.keys(localStorage)) if (OLD_STORAGE.test(key)) localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing was stored.
  }
}
