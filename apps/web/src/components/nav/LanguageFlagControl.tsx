import type { Language } from "@learncoreskills/preferences";
import { useLocation, useNavigate, useParams } from "react-router-dom";

export interface LanguageFlagControlProps {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LANGUAGES: { code: Language; flag: string; label: string }[] = [
  { code: "en", flag: "🇬🇧", label: "English" },
  { code: "fr", flag: "🇫🇷", label: "French" },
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
 *  preference (research.md Decision 4). Does not translate any UI text itself. */
export function LanguageFlagControl({ language, setLanguage }: LanguageFlagControlProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { lang } = useParams<{ lang: string }>();

  function switchTo(code: Language): void {
    navigate(pathWithLanguage(pathname, lang, code));
    setLanguage(code);
  }

  return (
    <div className="language-flag-control" role="group" aria-label="Language preference">
      {LANGUAGES.map(({ code, flag, label }) => (
        <button
          key={code}
          type="button"
          className={`language-flag${code === language ? " is-selected" : ""}`}
          aria-pressed={code === language}
          onClick={() => switchTo(code)}
        >
          <span aria-hidden="true">{flag}</span> {label}
        </button>
      ))}
    </div>
  );
}
