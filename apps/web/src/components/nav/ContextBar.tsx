import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { navContext, type LevelTarget, type PagePosition } from "../../domain/curriculum/navContext.js";
import { mathTopicLabel } from "../../domain/curriculum/topics.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { TopicIllustration } from "../TopicIllustration.js";
import "./ContextBar.css";

interface ContextBarProps {
  position: PagePosition;
  /** Changes whenever the page content (grade/topic/skill/tab) has actually switched. */
  pageKey: string;
  /** Topic id, for the banner illustration. */
  topicId: string;
  /** Subject name shown above the grade row, e.g. "Mathématiques". */
  subjectLabel: string;
  /** Grade name shown between the level arrows, e.g. "Niveau 6". */
  gradeLabel: string;
  /** The topic's name: the card's h1, and what is announced after a switch. */
  topicTitle: string;
  description: string;
  /** Progress summary for the current topic. */
  progress: ReactNode;
}

type DisabledReason = Extract<LevelTarget, { disabled: true }>["reason"];

const REASON_KEY = {
  easier: {
    "first-level": "nav.levelSwitcher.noEasier",
    "last-level": "nav.levelSwitcher.noEasier",
    "topic-missing": "nav.levelSwitcher.noTopicEasier",
  },
  harder: {
    "first-level": "nav.levelSwitcher.noHarder",
    "last-level": "nav.levelSwitcher.noHarder",
    "topic-missing": "nav.levelSwitcher.noTopicHarder",
  },
} as const satisfies Record<string, Record<DisabledReason, string>>;

/** 060 US3: sideways movement, in one card. Subject, then the grade row (◀ grade ▶) and the topic
 *  row (◀ topic ▶) with the topic's description and progress, then the topic icons of the current
 *  level. A switch is a normal link; once the new page has rendered, focus moves to its h1 and a
 *  polite live region announces it. */
export function ContextBar({ position, pageKey, topicId, subjectLabel, gradeLabel, topicTitle, description, progress }: ContextBarProps) {
  const { t, lang } = useTranslation();
  const context = navContext(position);
  const switched = useRef(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    document.querySelector<HTMLElement>("main h1")?.focus();
    setAnnouncement(t("nav.announcePage", { title: `${topicTitle} · ${gradeLabel}` }));
  }, [pageKey]);

  const markSwitched = () => {
    switched.current = true;
  };

  function levelControl(direction: "easier" | "harder", target: LevelTarget, arrow: string) {
    const label = t(direction === "easier" ? "nav.levelSwitcher.easier" : "nav.levelSwitcher.harder");
    if (target.disabled) {
      const noteId = `context-bar-note-${direction}`;
      return (
        <>
          <button type="button" className="context-bar-arrow" disabled aria-label={label} aria-describedby={noteId}>
            <span aria-hidden="true">{arrow}</span>
          </button>
          <span id={noteId} className="context-bar-note">
            {t(REASON_KEY[direction][target.reason])}
          </span>
        </>
      );
    }
    return (
      <Link to={`/${lang}${target.to}`} className="context-bar-arrow" aria-label={label} onClick={markSwitched}>
        <span aria-hidden="true">{arrow}</span>
      </Link>
    );
  }

  // Previous/next topic at this level; at either end the arrow is disabled.
  const topics = context.topicsAtLevel;
  const currentIndex = topics.findIndex((topic) => topic.current);
  const previousTopic = currentIndex > 0 ? topics[currentIndex - 1] : undefined;
  const nextTopic = currentIndex >= 0 && currentIndex < topics.length - 1 ? topics[currentIndex + 1] : undefined;

  function topicControl(direction: "previous" | "next", topic: { to: string } | undefined, arrow: string) {
    const label = t(direction === "previous" ? "nav.topicSwitcher.previous" : "nav.topicSwitcher.next");
    if (topic === undefined) {
      return (
        <button type="button" className="context-bar-arrow" disabled aria-label={label}>
          <span aria-hidden="true">{arrow}</span>
        </button>
      );
    }
    return (
      <Link to={`/${lang}${topic.to}`} className="context-bar-arrow" aria-label={label} onClick={markSwitched}>
        <span aria-hidden="true">{arrow}</span>
      </Link>
    );
  }

  return (
    <div className={`card context-bar context-bar-${position.grade.toLowerCase()}`}>
      <div className="context-bar-banner">
        <TopicIllustration topicId={topicId} />
      </div>
      <span className="context-bar-subject">{subjectLabel}</span>
      <div className="context-bar-row" role="group" aria-label={t("nav.levelSwitcher.label")}>
        {levelControl("easier", context.easierLevel, "◀")}
        <span className="context-bar-level">{gradeLabel}</span>
        {levelControl("harder", context.harderLevel, "▶")}
      </div>
      <div className="context-bar-row">
        {topicControl("previous", previousTopic, "◀")}
        <h1 className="context-bar-title" tabIndex={-1}>{topicTitle}</h1>
        {topicControl("next", nextTopic, "▶")}
      </div>
      <p className="context-bar-description">{description}</p>
      {progress}
      <div className="context-bar-live" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
