import { useState, type ReactNode } from "react";

import { CAPTAIN_LAYERS, CLOTHES, DEFAULT_CAPTAIN, EYE_COLOURS, HAIR_COLOURS, RETIRED_HAIR, SKINS, type Captain } from "../../domain/sea/captain.js";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainFace, CaptainPicture } from "./drawings/Captain.js";
import { OwlSays } from "./SeaFrame.js";

const LAYER_LABEL: Record<keyof Captain, PlainStringKey> = {
  size: "sea.captain.size",
  skin: "sea.captain.skin",
  hair: "sea.captain.hair",
  hairColour: "sea.captain.hairColour",
  clothes: "sea.captain.clothes",
  glasses: "sea.captain.glasses",
  eyes: "sea.captain.eyes",
  mouth: "sea.captain.mouth",
};
/** The order of the tabs. */
const TABS = ["hair", "hairColour", "eyes", "mouth", "skin", "clothes", "glasses", "size"] as const;
const SWATCHES: Partial<Record<keyof Captain, readonly string[]>> = { skin: SKINS, hairColour: HAIR_COLOURS, clothes: CLOTHES, eyes: EYE_COLOURS };

export interface CaptainMakerProps {
  look: Captain | null;
  onDone: (look: Captain) => void;
}

/** Make a captain: one thing to choose at a time, and every choice shows the captain wearing it, or the colour itself. */
export function CaptainMaker({ look: saved, onDone }: CaptainMakerProps) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Captain>(saved ?? DEFAULT_CAPTAIN);
  const [layer, setLayer] = useState<(typeof TABS)[number]>("hair");
  return (
    <div className="sea-sheet">
      <h1>{t("sea.captain.title")}</h1>
      <CaptainPicture look={look} className="sea-big-captain" />
      <div className="sea-tabs" role="tablist">
        {TABS.map((one) => (
          <button key={one} type="button" role="tab" aria-selected={one === layer} className="sea-tab" onClick={() => setLayer(one)}>
            {t(LAYER_LABEL[one])}
          </button>
        ))}
      </div>
      <div className="sea-choices" role="radiogroup" aria-label={t(LAYER_LABEL[layer])}>
        {Array.from({ length: CAPTAIN_LAYERS[layer] }, (_, i) => i)
          .filter((i) => layer !== "hair" || i !== RETIRED_HAIR)
          .map((i, place) => {
          const colour = SWATCHES[layer]?.[i];
          const worn = { ...look, [layer]: i };
          const picture: ReactNode =
            colour !== undefined ? (
              <span className="sea-swatch" style={{ background: colour }} />
            ) : layer === "size" ? (
              <CaptainPicture look={worn} />
            ) : (
              <CaptainFace look={worn} />
            );
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={look[layer] === i}
              aria-label={`${t(LAYER_LABEL[layer])} ${place + 1}`}
              className={colour === undefined ? "sea-choice sea-choice--picture" : "sea-choice"}
              onClick={() => setLook(worn)}
            >
              {picture}
            </button>
          );
        })}
      </div>
      <OwlSays
        say={t("sea.captain.say")}
        action={{ label: t("sea.captain.done"), onClick: () => onDone(look) }}
      />
    </div>
  );
}
