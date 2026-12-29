import { useTranslation } from "../i18n/useTranslation.js";

export type StatusFilter = "all" | "passed" | "not-yet";

export interface ListToolbarProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** Omit to hide the status filter (e.g. the Activity tab, whose tiles carry no status). */
  statusFilter?: StatusFilter;
  onStatusFilterChange?: (filter: StatusFilter) => void;
}

const FILTERS: {
  value: StatusFilter;
  labelKey: "subjectPage.filterAll" | "subjectPage.filterPassed" | "subjectPage.filterNotYet";
}[] = [
  { value: "all", labelKey: "subjectPage.filterAll" },
  { value: "passed", labelKey: "subjectPage.filterPassed" },
  { value: "not-yet", labelKey: "subjectPage.filterNotYet" },
];

/** Search box + optional status filter shown above the Syllabus and Activity lists. */
export function ListToolbar({ query, onQueryChange, statusFilter, onStatusFilterChange }: ListToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="list-toolbar">
      <div className="list-toolbar-search">
        <span className="list-toolbar-search-icon" aria-hidden="true">
          🔍
        </span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("subjectPage.searchPlaceholder")}
          aria-label={t("subjectPage.searchAriaLabel")}
        />
      </div>
      {statusFilter !== undefined && onStatusFilterChange !== undefined && (
        <div className="list-toolbar-filters" role="group" aria-label={t("subjectPage.filterAriaLabel")}>
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={statusFilter === filter.value}
              className={statusFilter === filter.value ? "active" : ""}
              onClick={() => onStatusFilterChange(filter.value)}
            >
              {t(filter.labelKey)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
