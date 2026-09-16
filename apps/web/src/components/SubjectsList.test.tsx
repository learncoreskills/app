import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { SubjectsList } from "./SubjectsList.js";

describe("SubjectsList", () => {
  it("shows a Mathematics link pointing to its subject page, and no other subject yet", () => {
    render(
      <MemoryRouter>
        <SubjectsList />
      </MemoryRouter>,
    );

    const mathLink = screen.getByRole("link", { name: "Mathematics" });
    expect(mathLink).toHaveAttribute("href", "/subjects/mathematics");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
