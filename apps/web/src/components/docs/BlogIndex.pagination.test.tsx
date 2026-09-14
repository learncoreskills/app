import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

const posts = Array.from({ length: 7 }, (_, i) => {
  const n = 7 - i;
  return {
    id: `post-${n}`,
    date: `2026-09-${String(n).padStart(2, "0")}`,
    title: `Post ${n}`,
    summary: `Summary for post ${n}.`,
    content: `# Post ${n}\n\nSummary for post ${n}.`,
  };
});

vi.mock("../../content/index.js", () => ({ blogPosts: posts }));

const { BlogIndex } = await import("./BlogIndex.js");

describe("BlogIndex pagination", () => {
  it("shows only 5 posts per page and lets you page through the rest", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <BlogIndex />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Post 7" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Post 2" })).not.toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /next/i }));

    expect(screen.getByRole("link", { name: "Post 2" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Post 7" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });
});
