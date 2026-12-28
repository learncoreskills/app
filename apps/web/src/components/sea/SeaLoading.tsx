import { useTranslation } from "../../i18n/useTranslation.js";
import { HomePicture, MapPicture } from "./drawings/shapes.js";
import { SeaFrame } from "./SeaFrame.js";

/** The frame at once, while the rest of the sea loads. */
export function SeaLoading({ at = "map" }: { at?: "home" | "map" }) {
  const { t } = useTranslation();
  return (
    <SeaFrame crumbs={[at === "home" ? { label: t("sea.home.short"), icon: <HomePicture /> } : { label: t("sea.map.short"), icon: <MapPicture /> }]} stars={0}>
      <div className="sea-sheet" aria-busy="true">
        <p>{t("sea.loading")}</p>
      </div>
    </SeaFrame>
  );
}
