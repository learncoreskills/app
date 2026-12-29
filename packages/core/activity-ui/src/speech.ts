/** True when the browser can read text aloud (Web Speech `speechSynthesis`). */
export const canSpeak = (): boolean =>
  typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

/**
 * Reads `text` aloud in the page language (070 FR-7, 079 F2). The one speak path: the replay button
 * and the scenes that say a number word both go through it. Does nothing when speech is unavailable,
 * so the visible word / numeral badge stays the fallback.
 */
export function speak(text: string, lang: "en" | "fr"): void {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "fr" ? "fr-FR" : "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
