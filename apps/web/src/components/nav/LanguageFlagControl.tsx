import type { Language } from "@learncoreskills/preferences";
import type { JSX } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { useTranslation } from "../../i18n/useTranslation.js";
import type { PlainStringKey } from "../../i18n/strings.js";

export interface LanguageFlagControlProps {
  setLanguage: (language: Language) => void;
}

/** someimprovements.md #3: emoji regional-indicator flags (🇬🇧/🇫🇷) fall back to plain text
 *  ("GB"/"FR") on Windows, which ships no default emoji font with flag glyphs — Twemoji-style
 *  images would need a network fetch or bundled asset, so these are drawn as tiny inline SVGs
 *  instead, which render identically on every OS. */
export function FlagGB(): JSX.Element {
  return (
    <svg viewBox="0 0 60 30" width="20" height="14" role="presentation">
      <rect width="60" height="30" fill="#00247d" />
      <path d="M0,0 60,30M60,0 0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 60,30M60,0 0,30" stroke="#cf142b" strokeWidth="2" />
      <path d="M30,0 30,30M0,15 60,15" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 30,30M0,15 60,15" stroke="#cf142b" strokeWidth="6" />
    </svg>
  );
}

export function FlagFR(): JSX.Element {
  return (
    <svg viewBox="0 0 3 2" width="20" height="14" role="presentation">
      <rect width="1" height="2" x="0" fill="#0055a4" />
      <rect width="1" height="2" x="1" fill="#fff" />
      <rect width="1" height="2" x="2" fill="#ef4135" />
    </svg>
  );
}

const LANGUAGES: { code: Language; Flag: () => JSX.Element; labelKey: PlainStringKey }[] = [
  { code: "en", Flag: FlagGB, labelKey: "languageFlagControl.english" },
  { code: "fr", Flag: FlagFR, labelKey: "languageFlagControl.french" },
];

/** 027-seo-optimization (FR-013, contracts/language-routing.contract.md §2): the equivalent path
 *  under a different `:lang` segment, substituting only that leading segment — the path after it
 *  is identical across languages by construction (routes.ts's own invariant). Falls back to that
 *  language's root when the current path has no `:lang` segment yet (e.g. a bare legacy path
 *  before its redirect fires). */
function pathWithLanguage(pathname: string, currentLang: string | undefined, next: Language): string {
  if (currentLang === "en" || currentLang === "fr") {
    const rest = pathname.slice(`/${currentLang}`.length);
    return `/${next}${rest}`;
  }
  return `/${next}/`;
}

/** Switches the language: navigates to the equivalent path under the new `:lang` segment (FR-013)
 *  and calls `setLanguage` to update the stored `localStorage` preference as a default-remembering
 *  convenience — the navigation is what actually changes rendered language, not the stored
 *  preference (research.md Decision 4). Does not translate any UI text itself.
 *  someimprovements.md #15: the URL's own `:lang` segment (not the `language` prop, which is only
 *  the stored preference) decides which flag renders as "selected" here, so the flag stays in sync
 *  with the URL even when it was reached by a direct/shared link or browser back/forward rather
 *  than by clicking a flag. */
export function LanguageFlagControl({ setLanguage }: LanguageFlagControlProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { lang } = useParams<{ lang: string }>();
  const { t } = useTranslation();
  const currentLang: Language = lang === "fr" ? "fr" : "en";

  function switchTo(code: Language): void {
    navigate(pathWithLanguage(pathname, lang, code));
    setLanguage(code);
  }

  return (
    <div className="language-flag-control" role="group" aria-label={t("languageFlagControl.ariaLabel")}>
      {LANGUAGES.map(({ code, Flag, labelKey }) => (
        <button
          key={code}
          type="button"
          className={`language-flag${code === currentLang ? " is-selected" : ""}`}
          aria-pressed={code === currentLang}
          onClick={() => switchTo(code)}
        >
          <span className="language-flag-icon" aria-hidden="true">
            <Flag />
          </span>{" "}
          <span className="language-flag-name">{t(labelKey)}</span>
        </button>
      ))}
    </div>
  );
}
