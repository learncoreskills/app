import { useEffect, useRef, useState } from "react";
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
  /** Text of the page's h1, announced after a switch. */
  title: string;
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

/** 060 US3: sideways movement. Level arrows (◀ K ▶, disabled not hidden, with a note saying why)
 *  and the topic icons of the current level. A switch is a normal link; once the new page has
 *  rendered, focus moves to its h1 and a polite live region announces it. */
export function ContextBar({ position, pageKey, title }: ContextBarProps) {
  const { t, lang } = useTranslation();
  const context = navContext(position);
  const switched = useRef(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    document.querySelector<HTMLElement>("main h1")?.focus();
    setAnnouncement(t("nav.announcePage", { title }));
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

  return (
    <div className="card context-bar">
      <div className="context-bar-levels" role="group" aria-label={t("nav.levelSwitcher.label")}>
        {levelControl("easier", context.easierLevel, "◀")}
        <span className="context-bar-level">{position.grade}</span>
        {levelControl("harder", context.harderLevel, "▶")}
      </div>
      <nav className="context-bar-topics" aria-label={t("nav.topicSwitcher.label")}>
        {context.topicsAtLevel.map((topic) => (
          <Link
            key={topic.id}
            to={`/${lang}${topic.to}`}
            className={`context-bar-topic${topic.current ? " context-bar-topic-current" : ""}`}
            aria-label={mathTopicLabel(topic.id, lang)}
            title={mathTopicLabel(topic.id, lang)}
            {...(topic.current ? { "aria-current": "page" as const } : { onClick: markSwitched })}
          >
            <TopicIllustration topicId={topic.id} />
          </Link>
        ))}
      </nav>
      <div className="context-bar-live" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
