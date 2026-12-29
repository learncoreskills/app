/** Offline use (099 US2): registers `/sw.js` and asks it to keep a sea. Does nothing where unsupported. */

export function registerOffline(enabled: boolean = import.meta.env.PROD): void {
  if (!enabled || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

/** `folder` is the sea's part of the address (`mathematics`). Failures (offline, storage full) are ignored. */
export function requestSeaCache(folder: string): void {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: "cache-sea", subject: folder }))
    .catch(() => {});
}
