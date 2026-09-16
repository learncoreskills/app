import type { Language } from "@learncoreskills/preferences";

import { useTranslation } from "../i18n/useTranslation.js";
import { LanguageFlagControl } from "./nav/LanguageFlagControl.js";

export interface SwitchLanguageCardProps {
  language: Language;
  setLanguage: (language: Language) => void;
}

/** 023-persistent-nav-menu (menu-restructure amendment, FR-011a/FR-016): the home-page card
 *  reached from AppNav's "Switch language" link. Outside this card, only the single currently
 *  selected flag shows (in the menu bar, FR-011) — the full English/French choice list lives only
 *  here now, instead of always being visible inline in the menu. Styled like the existing Subjects
 *  card and always rendered inline on the home page, matching SwitchKidCard's pattern. */
export function SwitchLanguageCard({ language, setLanguage }: SwitchLanguageCardProps) {
  const { t } = useTranslation();
  return (
    <div id="switch-language" className="card">
      <h2 className="card-title">
        <span aria-hidden="true">🌐</span>
        {t("switchLanguageCard.heading")}
      </h2>
      <LanguageFlagControl language={language} setLanguage={setLanguage} />
    </div>
  );
}
