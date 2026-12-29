import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ReportTree } from "../../report/reportTree.js";
import { ReportTreeView } from "./ReportTreeView.js";

const tree: ReportTree = {
  percentage: 60,
  topics: [
    {
      id: "numbers",
      label: "Numbers",
      percentage: 60,
      skills: [
        {
          id: "count",
          label: "Count a set",
          percentage: 60,
          activities: [
            { key: "a1", label: "Dot counting", percentage: 80 },
            { key: "a2", label: "Number line", percentage: null },
          ],
        },
      ],
    },
  ],
};

describe("ReportTreeView", () => {
  it("starts showing subject and topics only", () => {
    render(<ReportTreeView subjectLabel="Mathematics" tree={tree} />);
    expect(screen.getByText("Mathematics")).toBeTruthy();
    expect(screen.getByText("Numbers")).toBeTruthy();
    expect(screen.queryByText("Count a set")).toBeNull();
  });

  it("drills down one level at a time", () => {
    render(<ReportTreeView subjectLabel="Mathematics" tree={tree} />);
    fireEvent.click(screen.getByRole("button", { name: "Numbers" }));
    expect(screen.getByText("Count a set")).toBeTruthy();
    expect(screen.queryByText("Dot counting")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Count a set" }));
    expect(screen.getByText("80%")).toBeTruthy();
    expect(screen.getByText("not played yet")).toBeTruthy();
  });

  it("expands and collapses everything", () => {
    render(<ReportTreeView subjectLabel="Mathematics" tree={tree} />);
    fireEvent.click(screen.getByText("Expand all"));
    expect(screen.getByText("Dot counting")).toBeTruthy();
    fireEvent.click(screen.getByText("Collapse all"));
    expect(screen.queryByText("Numbers")).toBeNull();
  });
});
