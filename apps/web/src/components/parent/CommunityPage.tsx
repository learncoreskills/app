import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { earnedCards } from "../../community/cards.js";
import { changeProfile, fetchCountries, fetchRanking, join, leave, sendCards, type CountryTotal, type Ranking } from "../../community/client.js";
import { COUNTRIES } from "../../community/countries.js";
import { getJoin } from "../../community/store.js";
import { siteConfig, type SiteConfig } from "../../config/siteConfig.js";
import { useOpenSeas } from "../../domain/sea/seaWorlds.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { getQuest } from "../../storage/quest.js";
import { BuildInfo } from "../BuildInfo.js";
import { AdultCheck } from "./AdultCheck.js";

import "../../docs.css";

interface Rankings {
  world: Ranking;
  country: Ranking | null;
  countries: CountryTotal[];
}

/** Optional community (099 US6): join, nickname, country, rankings, leave. Adults only. */
export function CommunityPage({ config = siteConfig }: { config?: SiteConfig }) {
  const { t, lang } = useTranslation();
  const { children, activeChildId } = useProfiles();
  const seas = useOpenSeas();
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [joined, setJoined] = useState(() => (activeChildId === null ? null : getJoin(activeChildId)));
  const [country, setCountry] = useState(joined?.country ?? "");
  const [rankings, setRankings] = useState<Rankings | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [message, setMessage] = useState<PlainStringKey | null>(null);

  const names = new Intl.DisplayNames([lang], { type: "region" });
  const nameOf = (code: string) => names.of(code) ?? code;
  const countries = [...COUNTRIES].sort((a, b) => nameOf(a).localeCompare(nameOf(b), lang));
  const playerId = joined?.playerId;
  const mine = joined?.country ?? null;

  const loadRankings = useCallback(async () => {
    if (playerId === undefined) return;
    try {
      const [world, local, totals] = await Promise.all([
        fetchRanking(playerId),
        mine === null ? Promise.resolve(null) : fetchRanking(playerId, mine),
        fetchCountries(),
      ]);
      setRankings({ world, country: local, countries: totals });
    } catch {
      setRankings(null);
    }
  }, [playerId, mine]);

  useEffect(() => {
    if (adult && config.communityEnabled) void loadRankings();
  }, [adult, config, loadRankings]);

  const page = (content: React.ReactNode) => (
    <div className="docs-theme">
      <main className="docs-main">
        {content}
        <p>
          <Link to={`/${lang}/parent`}>{t("community.back")}</Link>
        </p>
      </main>
      <BuildInfo />
    </div>
  );

  if (!config.communityEnabled) {
    return page(
      <div className="card">
        <h1>{t("community.heading")}</h1>
        <p>{t("community.closed")}</p>
      </div>,
    );
  }
  if (!adult) return page(<AdultCheck onPass={() => setAdult(true)} headingKey="community.heading" />);
  if (activeChildId === null) {
    return page(
      <div className="card">
        <h1>{t("community.heading")}</h1>
        <p>{t("parentArea.noActiveChild")}</p>
      </div>,
    );
  }
  const childId = activeChildId;
  const alias = children.find((c) => c.id === childId)?.alias ?? "";

  async function act(work: () => Promise<void>): Promise<void> {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } catch {
      setMessage("community.error");
    } finally {
      setBusy(false);
    }
  }

  const doJoin = () =>
    act(async () => {
      await join(childId, country === "" ? null : country);
      await sendCards(childId, earnedCards(getQuest(childId).friends, seas), config.communityEnabled);
      setJoined(getJoin(childId));
    });

  const doChange = (change: Parameters<typeof changeProfile>[1]) =>
    act(async () => {
      setJoined(await changeProfile(childId, change));
    });

  const doLeave = () =>
    act(async () => {
      const removed = await leave(childId);
      setJoined(null);
      setRankings(null);
      setLeaving(false);
      setConsent(false);
      setCountry("");
      setMessage(removed ? "community.left" : "community.leftPending");
    });

  const countrySelect = (value: string, onChange: (next: string) => void) => (
    <label>
      {t("community.country")}{" "}
      <select value={value} disabled={busy} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t("community.noCountry")}</option>
        {countries.map((code) => (
          <option key={code} value={code}>
            {nameOf(code)}
          </option>
        ))}
      </select>
    </label>
  );

  const table = (title: string, ranking: Ranking) => (
    <section className="card">
      <h2>{title}</h2>
      {ranking.me !== undefined && <p>{t("community.rank", { rank: ranking.me.rank })}</p>}
      <table>
        <thead>
          <tr>
            <th scope="col">{t("community.nickname")}</th>
            <th scope="col">{t("community.friends")}</th>
          </tr>
        </thead>
        <tbody>
          {ranking.top.map((row, i) => (
            <tr key={i}>
              <td>{row.nickname}</td>
              <td>{row.totalCards}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );

  return page(
    <>
      <div className="card">
        <h1>{t("community.heading")}</h1>
        <p>{t("community.intro")}</p>
        <ul>
          <li>{t("community.sent")}</li>
          <li>{t("community.notSent")}</li>
          <li>{t("community.removal")}</li>
        </ul>
        <p>
          <Link to={`/${lang}/privacy`}>{t("community.privacyLink")}</Link>
        </p>
      </div>
      {joined === null ? (
        <div className="card">
          <p>
            <label>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {t("community.consent")}
            </label>
          </p>
          <p>{countrySelect(country, setCountry)}</p>
          <button type="button" className="btn btn-teal" disabled={!consent || busy} onClick={() => void doJoin()}>
            {t("community.join", { alias })}
          </button>
        </div>
      ) : (
        <div className="card">
          <p>{t("community.you", { alias, nickname: joined.nickname })}</p>
          <p>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void doChange({ newNickname: true })}>
              {t("community.newNickname")}
            </button>
          </p>
          <p>{countrySelect(joined.country ?? "", (next) => void doChange({ country: next === "" ? null : next }))}</p>
          {leaving ? (
            <div role="dialog" aria-label={t("community.leave")}>
              <p>{t("community.leaveConfirm")}</p>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void doLeave()}>
                {t("community.leaveYes")}
              </button>{" "}
              <button type="button" className="btn btn-ghost" onClick={() => setLeaving(false)}>
                {t("community.cancel")}
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setLeaving(true)}>
              {t("community.leave")}
            </button>
          )}
        </div>
      )}
      {message !== null && <p role={message === "community.error" ? "alert" : "status"}>{t(message)}</p>}
      {joined !== null && rankings !== null && (
        <>
          {table(t("community.world"), rankings.world)}
          {rankings.country !== null && mine !== null && table(nameOf(mine), rankings.country)}
          <section className="card">
            <h2>{t("community.byCountry")}</h2>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t("community.country")}</th>
                  <th scope="col">{t("community.players")}</th>
                  <th scope="col">{t("community.friends")}</th>
                </tr>
              </thead>
              <tbody>
                {rankings.countries.map((row) => (
                  <tr key={row.country}>
                    <td>{nameOf(row.country)}</td>
                    <td>{row.players}</td>
                    <td>{row.totalCards}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>,
  );
}
