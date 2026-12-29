import { useSyncExternalStore } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import { HomePicture, MapPicture } from "./drawings/shapes.js";
import { SeaFrame } from "./SeaFrame.js";

function subscribeToNetwork(listener: () => void): () => void {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** What the middle of a sea says while it waits. Offline, what was never stored cannot arrive (099 US2). */
export function SeaWaiting() {
  const { t } = useTranslation();
  const online = useSyncExternalStore(subscribeToNetwork, () => navigator.onLine, () => true);
  return (
    <div className="sea-sheet" aria-busy={online}>
      <p>{t(online ? "sea.loading" : "sea.needsInternet")}</p>
    </div>
  );
}

/** The frame at once, while the rest of the sea loads. */
export function SeaLoading({ at = "map" }: { at?: "home" | "map" }) {
  const { t } = useTranslation();
  return (
    <SeaFrame crumbs={[at === "home" ? { label: t("sea.home.short"), icon: <HomePicture /> } : { label: t("sea.map.short"), icon: <MapPicture /> }]} stars={0}>
      <SeaWaiting />
    </SeaFrame>
  );
}
