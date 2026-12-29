import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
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
    const spy = vi.spyOn(exportChildModule, "exportChild").mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<ExportChildButton childId="child-1" />);
    await user.click(screen.getByRole("button"));

    expect(spy).toHaveBeenCalledWith("child-1");
  });

  describe("French localization (028-french-localization)", () => {
    it("renders the button label in French", () => {
      render(
        <MemoryRouter initialEntries={["/fr/parent"]}>
          <Routes>
            <Route path="/:lang/*" element={<ExportChildButton childId="child-1" />} />
          </Routes>
        </MemoryRouter>,
      );

      expect(
        screen.getByRole("button", { name: "Exporter les données de cet enfant" }),
      ).toBeInTheDocument();
    });
  });
});
