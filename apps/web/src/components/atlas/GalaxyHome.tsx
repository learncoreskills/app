import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { ATLAS_WORLDS, atlasWorld } from "../../domain/atlas/atlasContent.js";
import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { subjectLabelFor } from "../../domain/curriculum/subjectSyllabus.js";
import { useAtlas } from "../../hooks/useAtlas.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { nextAdventure } from "../../report/atlasModel.js";
import { useChildGrade } from "../../hooks/useChildGrade.js";
import { GRADE_TIER } from "../../domain/curriculum/subjectSyllabus.js";
import { avatarFor } from "../avatar.js";
import { DOMAIN_ICONS } from "../SubjectsList.js";
import { themeVars } from "./WorldStage.js";
import type { ChildProfile } from "@learncoreskills/profiles";
import "./GalaxyHome.css";

/**
 * The home page's space: every subject is a galaxy, every topic a world. Mathematics is the galaxy
 * that is open (its worlds orbit in it); the other subjects are galaxies still to be reached, each
 * still a real link to its own page. With a child, a greeting and the next adventure sit on top.
 */
export function GalaxyHome({ child }: { child: ChildProfile | undefined }) {
  const { t, lang } = useTranslation();
  const { atlas } = useAtlas(child?.id ?? null);
  const { currentGrade } = useChildGrade(child?.id ?? null);
  const tier = currentGrade === null ? null : GRADE_TIER[currentGrade];
  const next = atlas === null ? null : nextAdventure(atlas, tier);
  const nextWorld = next === null ? undefined : atlasWorld(next.world);
  // The first-visit intro owns the page's h1; with a child the galaxy greeting is the h1.
  const Title = child !== undefined ? "h1" : "h2";
  const others = skillsFrameworkDomains.filter((d) => d.domainKey !== "mathematics");

  return (
    <section className="galaxy-home" aria-labelledby="galaxy-home-title">
      <div className="galaxy-sky" aria-hidden="true" />
      <header className="galaxy-greeting">
        {child !== undefined && (
          <span className="galaxy-avatar" aria-hidden="true">
            {avatarFor(child)}
          </span>
        )}
        <div>
          <Title id="galaxy-home-title">{child !== undefined ? `${t("atlas.readyExplorer")} ${child.alias}` : t("atlas.galaxies")}</Title>
          <p>{t("atlas.galaxyIntro")}</p>
        </div>
        {next !== null && nextWorld !== undefined && (
          <Link className="atlas-cta" to={`/${lang}${next.country.path}`} style={themeVars(nextWorld)}>
            <span aria-hidden="true">{nextWorld.mascot}</span>
            <span>
              <strong>{t("atlas.nextAdventure")}</strong>
              <small>
                {next.country.name} · {nextWorld.name[lang]}
              </small>
            </span>
          </Link>
        )}
      </header>

      <ul className="galaxy-list">
        <li className="galaxy galaxy--open">
          <div className="galaxy-art" aria-hidden="true">
            <span className="galaxy-disc" />
            <span className="galaxy-core">🧮</span>
            <span className="galaxy-orbit">
              {ATLAS_WORLDS.slice(0, 8).map((w, i) => (
                <span key={w.id} className="galaxy-world" style={{ "--a": `${i * 45}deg`, "--c": w.c1 } as CSSProperties}>
                  <span>{w.emblem}</span>
                </span>
              ))}
            </span>
          </div>
          <div className="galaxy-body">
            <p className="galaxy-kicker">{t("atlas.galaxyOf")}</p>
            <h2 className="galaxy-title">
              <Link to={`/${lang}/mathematics`}>{subjectLabelFor("mathematics", lang)}</Link>
            </h2>
            <p className="galaxy-stats">
              {atlas === null ? ATLAS_WORLDS.length : atlas.worlds.length} {t("atlas.worldsCount")}
              {atlas !== null && (
                <>
                  {" "}
                  · ★ {atlas.stars}/{atlas.maxStars}
                </>
              )}
            </p>
            <Link className="atlas-cta galaxy-enter" to={`/${lang}/mathematics`} style={{ "--w1": "#0e9aa7" } as CSSProperties}>
              <span aria-hidden="true">🚀</span>
              <strong>{t("atlas.enterGalaxy")}</strong>
            </Link>
          </div>
        </li>
        {others.map((d, i) => (
          <li key={d.domainKey} className="galaxy galaxy--soon" style={{ "--hue": `${(i * 47 + 200) % 360}` } as CSSProperties}>
            <Link to={`/${lang}/${d.domainKey}`} className="galaxy-soonlink">
              <span className="galaxy-art galaxy-art--small" aria-hidden="true">
                <span className="galaxy-disc" />
                <span className="galaxy-core">{DOMAIN_ICONS[d.domainKey] ?? "✨"}</span>
              </span>
              <span className="galaxy-soonname">{subjectLabelFor(d.domainKey, lang)}</span>
              <span className="galaxy-soonnote">{t("atlas.galaxySoon")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
