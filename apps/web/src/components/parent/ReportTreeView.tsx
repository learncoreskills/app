import { useState } from "react";

import { useTranslation } from "../../i18n/useTranslation.js";
import type { ReportTree } from "../../report/reportTree.js";

export interface ReportTreeViewProps {
  subjectLabel: string;
  tree: ReportTree;
}

interface Node {
  id: string;
  label: string;
  percentage: number | null;
  children: Node[];
}

const SUBJECT_ID = "subject";

function toNodes(tree: ReportTree): Node[] {
  return tree.topics.map((topic) => ({
    id: `t:${topic.id}`,
    label: topic.label,
    percentage: topic.percentage,
    children: topic.skills.map((skill) => ({
      id: `s:${topic.id}:${skill.id}`,
      label: skill.label,
      percentage: skill.percentage,
      children: skill.activities.map((a) => ({
        id: `a:${topic.id}:${skill.id}:${a.key}`,
        label: a.label,
        percentage: a.percentage,
        children: [],
      })),
    })),
  }));
}

function expandableIds(nodes: Node[]): string[] {
  return nodes.flatMap((n) => (n.children.length === 0 ? [] : [n.id, ...expandableIds(n.children)]));
}

/**
 * Drill-down view of the progress report: subject and its percentage, then topics, skills and
 * activity scores one level at a time. Each row toggles on its own; "Expand all" / "Collapse all"
 * open or close everything. Starts with only the subject's topics visible.
 */
export function ReportTreeView({ subjectLabel, tree }: ReportTreeViewProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Set<string>>(() => new Set([SUBJECT_ID]));
  const nodes = toNodes(tree);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const percent = (value: number | null) =>
    value === null ? (
      <span className="report-tree-percent report-tree-percent--none">{t("progressReport.notPlayed")}</span>
    ) : (
      <span className="report-tree-percent">{Math.round(value)}%</span>
    );

  const row = (id: string, label: string, value: number | null, expandable: boolean) => (
    <div className="report-tree-row">
      {expandable ? (
        <button
          type="button"
          className="report-tree-toggle"
          aria-expanded={open.has(id)}
          aria-label={label}
          onClick={() => toggle(id)}
        >
          {open.has(id) ? "▾" : "▸"}
        </button>
      ) : (
        <span className="report-tree-toggle" aria-hidden="true" />
      )}
      <span className="report-tree-name">{label}</span>
      {percent(value)}
    </div>
  );

  const renderNodes = (list: Node[]) => (
    <ul>
      {list.map((n) => (
        <li key={n.id}>
          {row(n.id, n.label, n.percentage, n.children.length > 0)}
          {open.has(n.id) && n.children.length > 0 && renderNodes(n.children)}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="report-tree-wrap">
      <div className="report-tree-toolbar">
        <button type="button" onClick={() => setOpen(new Set([SUBJECT_ID, ...expandableIds(nodes)]))}>
          {t("progressReport.expandAll")}
        </button>
        <button type="button" onClick={() => setOpen(new Set())}>
          {t("progressReport.collapseAll")}
        </button>
      </div>
      <ul className="report-tree">
        <li>
          {row(SUBJECT_ID, subjectLabel, tree.percentage, nodes.length > 0)}
          {open.has(SUBJECT_ID) && nodes.length > 0 && renderNodes(nodes)}
        </li>
      </ul>
    </div>
  );
}
