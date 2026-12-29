// @vitest-environment jsdom
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useRouteMetadata } from "./useRouteMetadata.js";

let go: (to: string) => void = () => {};

function Probe() {
  useRouteMetadata();
  const navigate = useNavigate();
  go = navigate;
  return null;
}

function page(title: string, description: string): string {
  return `<html><head><title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="https://x.test/${title}"></head><body></body></html>`;
}

describe("useRouteMetadata", () => {
  beforeEach(() => {
    document.head.innerHTML = "<title>Initial</title>";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) =>
        path === "/en/missing"
          ? { ok: false, text: async () => "" }
          : { ok: true, text: async () => page(`T${path}`, `D${path}`) },
      ),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the prerendered head on first render, then follows client-side navigation", async () => {
    render(
      <MemoryRouter initialEntries={["/en"]}>
        <Probe />
      </MemoryRouter>,
    );
    expect(document.title).toBe("Initial");
    expect(fetch).not.toHaveBeenCalled();

    act(() => go("/en/parent"));
    await waitFor(() => expect(document.title).toBe("T/en/parent"));
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe("D/en/parent");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://x.test/T/en/parent");
  });

  it("leaves the head alone when the route has no prerendered page", async () => {
    render(
      <MemoryRouter initialEntries={["/en"]}>
        <Probe />
      </MemoryRouter>,
    );
    act(() => go("/en/missing"));
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(document.title).toBe("Initial");
  });
});
