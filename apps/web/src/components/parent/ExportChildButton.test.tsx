import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as exportChildModule from "../../io/exportChild.js";
import { ExportChildButton } from "./ExportChildButton.js";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("ExportChildButton", () => {
  it("is disabled when there is no active child", () => {
    render(<ExportChildButton childId={null} />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("calls exportChild with the active child's id when clicked", async () => {
    const spy = vi.spyOn(exportChildModule, "exportChild").mockImplementation(() => {});
    const user = userEvent.setup();

    render(<ExportChildButton childId="child-1" />);
    await user.click(screen.getByRole("button"));

    expect(spy).toHaveBeenCalledWith("child-1");
  });
});
