import { useState, type ReactNode } from "react";

import { CAPTAIN_LAYERS, CLOTHES, DEFAULT_CAPTAIN, HAIR_COLOURS, SKINS, type Captain } from "../../domain/sea/captain.js";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { CaptainPicture } from "./drawings/Captain.js";
import { OwlSays } from "./SeaFrame.js";

const LAYER_LABEL: Record<keyof Captain, PlainStringKey> = {
  size: "sea.captain.size",
  skin: "sea.captain.skin",
  hair: "sea.captain.hair",
  hairColour: "sea.captain.hairColour",
  clothes: "sea.captain.clothes",
  glasses: "sea.captain.glasses",
};
const SWATCHES: Partial<Record<keyof Captain, readonly string[]>> = { skin: SKINS, hairColour: HAIR_COLOURS, clothes: CLOTHES };

export interface CaptainMakerProps {
  look: Captain | null;
  onDone: (look: Captain) => void;
}

/** Make a captain with pictures only: every choice shows the captain wearing it, or the colour itself. */
export function CaptainMaker({ look: saved, onDone }: CaptainMakerProps) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Captain>(saved ?? DEFAULT_CAPTAIN);
  return (
    <div className="sea-sheet">
      <h1>{t("sea.captain.title")}</h1>
      <CaptainPicture look={look} className="sea-big-captain" />
      <div className="sea-layers">
        {(Object.keys(CAPTAIN_LAYERS) as (keyof Captain)[]).map((layer) => (
          <div key={layer} className="sea-choices" role="radiogroup" aria-label={t(LAYER_LABEL[layer])}>
            {Array.from({ length: CAPTAIN_LAYERS[layer] }, (_, i) => {
              const colour = SWATCHES[layer]?.[i];
              const picture: ReactNode =
                colour === undefined ? <CaptainPicture look={{ ...look, [layer]: i }} /> : <span className="sea-swatch" style={{ background: colour }} />;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={look[layer] === i}
                  aria-label={`${t(LAYER_LABEL[layer])} ${i + 1}`}
                  className={colour === undefined ? "sea-choice sea-choice--picture" : "sea-choice"}
                  onClick={() => setLook({ ...look, [layer]: i })}
                >
                  {picture}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <OwlSays
        say={t("sea.captain.say")}
        action={{ label: t("sea.captain.done"), onClick: () => onDone(look) }}
      />
    </div>
  );
}
