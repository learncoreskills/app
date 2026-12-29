// Feedback sound for answers (spec 072 sound addition): a short rising chime for a correct answer,
// a soft two-note drop for a wrong one. Silent when the child has muted it, and when the browser
// has no audio output. The mute choice is per device and survives reloads.

const MUTE_KEY = "lcs.feedbackSound.muted";

let ctx: AudioContext | undefined;

export function isFeedbackSoundOn(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) !== "1";
  } catch {
    return true;
  }
}

export function setFeedbackSoundOn(on: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, on ? "0" : "1");
  } catch {
    // Storage unavailable (private window): the choice lasts for this page only.
  }
}

export function playFeedbackSound(kind: "correct" | "wrong"): void {
  if (!isFeedbackSoundOn()) return;
  try {
    ctx ??= new AudioContext();
    const now = ctx.currentTime;
    const notes = kind === "correct" ? [523.25, 659.25, 783.99] : [220, 185];
    notes.forEach((freq, i) => {
      const start = now + i * 0.12;
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = kind === "correct" ? "sine" : "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  } catch {
    // No audio output in this browser: stay silent.
  }
}
