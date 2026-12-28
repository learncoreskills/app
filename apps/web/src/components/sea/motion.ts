/** True when screens may move: the browser can animate and the device does not ask for reduced motion. */
export function canMove(): boolean {
  if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") return false;
  return !(typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

export const SAIL_EASING = "cubic-bezier(.6,0,.25,1)";
