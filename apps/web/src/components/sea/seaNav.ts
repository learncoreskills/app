import type { CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import type { SkillsFrameworkTier } from "../../domain/curriculum/skillsFrameworkSkills.js";
import type { CreatureId } from "../../domain/sea/creatures.js";
import { seaOf, seaWorld, type OpenSea } from "../../domain/sea/seaWorlds.js";
import type { NextStep } from "../../domain/sea/questLogic.js";
import { useTranslation } from "../../i18n/useTranslation.js";

/** Addresses of the game, without the language segment. A sea's map is at the sea's own address (`/mathematics`). */
export const HOME_PATH = "/";
export const COLLECTION_PATH = "/collection";
export const CAPTAIN_PATH = `${COLLECTION_PATH}/captain`;
export const creaturePath = (id: CreatureId): string => `${COLLECTION_PATH}/${id}`;
/** Last segment of a key island's challenge; no activity uses this slug. */
export const REVIEW_SEGMENT = "review";
export const islandPath = (world: string, tier?: SkillsFrameworkTier): string =>
  `${seaOf(world)!.path}/${seaWorld(world)!.slug}${tier === undefined ? "" : `/${tier.toLowerCase()}`}`;
export const reviewPath = (world: string, tier: SkillsFrameworkTier): string => `${islandPath(world, tier)}/${REVIEW_SEGMENT}`;

/** The island's one colour; the class `sea-w` next to it derives the darker, ground and button shades. */
export const worldVars = (world: string | undefined): CSSProperties =>
  ({ "--w": (world === undefined ? undefined : seaWorld(world))?.colour }) as CSSProperties;

/** A place on the trail that can be behind the current one in the browser's history. */
export type Place = "home" | `map:${string}` | "collection" | `island:${string}`;
export const mapPlace = (sea: OpenSea): Place => `map:${sea.id}`;

/**
 * Moving around the sea so that the browser's Back button always matches the trail: every step deeper remembers the
 * places behind it (in the history entry), and a step up goes back to that very entry when there is one.
 */
export function useSail() {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const saved = (location.state as { trail?: unknown } | null)?.trail;
  const trail: Place[] = Array.isArray(saved) ? (saved as Place[]) : [];
  const to = (path: string) => `/${lang}${path}`;

  return {
    to,
    /** This entry's own state, for a link that swaps the screen for a sibling. */
    state: location.state as unknown,
    /** `state` for a link (or push) that goes one level deeper from `here`. */
    from: (here: Place) => ({ trail: [...trail, here] }),
    deeper: (path: string, here: Place) => navigate(to(path), { state: { trail: [...trail, here] } }),
    /** Back up to a place on the trail. */
    up: (place: Place, path: string) => {
      const at = trail.lastIndexOf(place);
      if (at >= 0) navigate(at - trail.length);
      else navigate(to(path), { replace: true });
    },
    /** Swap the current screen for a sibling (another grade, the neighbour island): Back does not visit it twice. */
    swap: (path: string) => navigate(to(path), { replace: true, state: location.state }),
    /** To a game or a challenge from anywhere, with its island behind it. */
    toStep: (step: NextStep, tier: SkillsFrameworkTier, here: Place | "game") => {
      const world = step.kind === "stop" ? step.world : step.group.keyWorld;
      const path = step.kind === "stop" ? step.stop.path : reviewPath(world, tier);
      const island: Place = `island:${world}`;
      if (here === island) {
        navigate(to(path), { state: { trail: [...trail, island] } });
      } else if (here === "game") {
        if (trail[trail.length - 1] === island) navigate(to(path), { replace: true, state: location.state });
        else {
          navigate(to(islandPath(world, tier)), { replace: true, state: { trail } });
          navigate(to(path), { state: { trail: [...trail, island] } });
        }
      } else {
        navigate(to(islandPath(world, tier)), { state: { trail: [...trail, here] } });
        navigate(to(path), { state: { trail: [...trail, here, island] } });
      }
    },
  };
}

export type Sail = ReturnType<typeof useSail>;
