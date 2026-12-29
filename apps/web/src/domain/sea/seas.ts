import type { OpenSea } from "./seaWorlds.js";
import { skillsFrameworkDomains } from "../curriculum/skillsFramework.js";

/** Presentational emoji per subject (decorative). */
export const SEA_ICONS: Record<string, string> = {
  mathematics: "🧮",
  "language-literacy": "📖",
  science: "🔬",
  geography: "🌍",
  history: "🏛️",
  "civics-ethics": "🤝",
  "money-financial-literacy": "💰",
  "digital-literacy": "💻",
  "physical-skills-sport": "⚽",
  "health-safety-first-aid": "🩹",
  music: "🎵",
  "visual-arts": "🎨",
  "dance-drama-performance": "🎭",
  "practical-life": "🧺",
  "outdoors-nature": "🌲",
  "social-emotional": "💛",
  "learning-how-to-learn": "🧠",
  "second-language": "🗣️",
  "games-logic-strategy": "♟️",
  "general-knowledge": "💡",
};

/** The subjects nobody can play yet, in the framework's order: seas in the mist on the main page. */
export const seasInTheMist = (open: readonly OpenSea[]): { id: string; icon: string }[] =>
  skillsFrameworkDomains.flatMap(({ domainKey: id }) => (open.some((sea) => sea.id === id) ? [] : [{ id, icon: SEA_ICONS[id] ?? "📖" }]));
