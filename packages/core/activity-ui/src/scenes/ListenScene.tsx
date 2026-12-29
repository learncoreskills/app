import { useEffect, useState, useSyncExternalStore } from "react";

import type { ListenScene as ListenSceneData } from "@learncoreskills/plugin-engine";

import type { SceneRendererProps } from "../sceneTypes.js";
import { hasVoice, speak } from "../speech.js";
import { useTranslation } from "../translation.js";

/** Voices arrive after the page does, on some devices. */
function onVoices(changed: () => void): () => void {
  const speech = typeof window === "undefined" ? undefined : window.speechSynthesis;
  speech?.addEventListener?.("voiceschanged", changed);
  return () => speech?.removeEventListener?.("voiceschanged", changed);
}

/** Hear it, then tap the answer (099 US5). Nothing is recorded: the device reads aloud. */
export function ListenScene({ scene, outcome, onAnswer, correctAnswer }: SceneRendererProps<ListenSceneData>) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<string | null>(null);
  const heard = useSyncExternalStore(onVoices, () => hasVoice(scene.lang), () => false);
  const locked = outcome !== "pending" || picked !== null || onAnswer === undefined;

  // Said once by itself; a browser that waits for a first tap still has the button.
  useEffect(() => {
    if (heard) speak(scene.say, scene.lang);
  }, [heard, scene]);

  return (
    <div className="scene-listen">
      {heard ? (
        <button type="button" className="pick-choice pick-choice--same" onClick={() => speak(scene.say, scene.lang)}>
          <span aria-hidden="true">🔊 </span>
          {t("scene.replay")}
        </button>
      ) : (
        <p className="listen-words" lang={scene.lang}>
          {scene.say}
        </p>
      )}
      <div className="pick-choices">
        {scene.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`pick-choice pick-choice--same${picked === option.id || (outcome !== "pending" && option.id === correctAnswer) ? " pick-choice--picked" : ""}`}
            lang={scene.lang}
            disabled={locked}
            onClick={() => {
              setPicked(option.id);
              onAnswer?.(option.id);
            }}
          >
            {option.emoji !== undefined && <span aria-hidden="true">{option.emoji} </span>}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
