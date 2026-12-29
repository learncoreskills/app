import { useState, type FormEvent } from "react";

import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";

function randomInt(min: number, max: number): number {
  const range = max - min + 1;
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return min + (buf[0]! % range);
}

function newPair(): readonly [number, number] {
  return [randomInt(100, 999), randomInt(11, 99)];
}

/** Adult-level gate (3-digit x 2-digit product). A deterrent, not authentication; nothing is stored. */
export function AdultCheck({
  onPass,
  headingKey = "backup.heading",
  introKey = "backup.gate.intro",
}: {
  onPass: () => void;
  headingKey?: PlainStringKey;
  introKey?: PlainStringKey;
}) {
  const { t } = useTranslation();
  const [[a, b], setPair] = useState(newPair);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (answer.trim() === String(a * b)) {
      onPass();
      return;
    }
    setWrong(true);
    setAnswer("");
    setPair(newPair());
  }

  return (
    <form className="card" onSubmit={submit} aria-label={t("backup.gate.ariaLabel")}>
      <h1>{t(headingKey)}</h1>
      <p>{t(introKey)}</p>
      <label>
        {`${a} × ${b} = `}
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={answer}
          aria-label={t("backup.gate.answerLabel")}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </label>{" "}
      <button type="submit" className="btn btn-teal">
        {t("backup.gate.submit")}
      </button>
      {wrong && <p role="alert">{t("backup.gate.wrong")}</p>}
    </form>
  );
}
