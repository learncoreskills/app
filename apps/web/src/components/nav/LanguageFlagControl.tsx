import type { Language } from "@learncoreskills/preferences";

export interface LanguageFlagControlProps {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LANGUAGES: { code: Language; flag: string; label: string }[] = [
  { code: "en", flag: "🇬🇧", label: "English" },
  { code: "fr", flag: "🇫🇷", label: "French" },
];

/** Records a language preference only — does not translate any UI text (FR-013). */
export function LanguageFlagControl({ language, setLanguage }: LanguageFlagControlProps) {
  return (
    <div className="language-flag-control" role="group" aria-label="Language preference">
      {LANGUAGES.map(({ code, flag, label }) => (
        <button
          key={code}
          type="button"
          className={`language-flag${code === language ? " is-selected" : ""}`}
          aria-pressed={code === language}
          onClick={() => setLanguage(code)}
        >
          <span aria-hidden="true">{flag}</span> {label}
        </button>
      ))}
    </div>
  );
}
