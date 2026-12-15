import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes, useParams } from "react-router-dom";
import userEvent from "@testing-library/user-event";

import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { AtlasLogbook } from "../parent/AtlasLogbook.js";
import { AtlasPage } from "./AtlasPage.js";
import { WorldStage, useReportOutcome } from "./WorldStage.js";

beforeEach(() => {
  window.localStorage.clear();
});

/** Mirrors App.tsx's dispatcher: the segments after /mathematics become the page's props. */
function Atlas() {
  const { world, grade, activity } = useParams<{ world?: string; grade?: string; activity?: string }>();
  return <AtlasPage world={world} grade={grade} activity={activity} />;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/mathematics" element={<Atlas />} />
          <Route path="/:lang/mathematics/:world" element={<Atlas />} />
          <Route path="/:lang/mathematics/:world/:grade" element={<Atlas />} />
          <Route path="/:lang/mathematics/:world/:grade/:activity" element={<Atlas />} />
        </Routes>
      </ProfilesProvider>
    </MemoryRouter>,
  );
}

describe("AtlasPage (080)", () => {
  it("asks to choose an explorer when no child is active", () => {
    renderAt("/en/mathematics");
    expect(screen.getByText("Choose who is exploring to open the map.")).toBeInTheDocument();
  });

  it("shows a themed card per world, each linking to a readable address", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics");
    expect(await screen.findByText("Next adventure")).toBeInTheDocument();
    expect(screen.getAllByText("Numeria").length).toBeGreaterThan(0);
    expect(document.querySelector('a[href="/en/mathematics/fractions"]')).not.toBeNull();
    expect(document.querySelector('a[href="/en/mathematics/number-sense"]')).not.toBeNull();
  });

  it("draws the galaxy as a map: one planet per world, each opening that world", async () => {
    createChildProfile(window.localStorage, "Alex");
    const { container } = renderAt("/en/mathematics");
    await screen.findByText("Next adventure");
    const planets = Array.from(container.querySelectorAll<SVGAElement>(".galaxy-planet"));
    expect(planets.length).toBe(16);
    expect(planets.map((p) => p.getAttribute("href"))).toContain("/en/mathematics/fractions");
  });

  it("draws the world's own map above its levels: one island per land, one pin per activity, zoom", async () => {
    createChildProfile(window.localStorage, "Alex");
    const { container } = renderAt("/en/mathematics/fractions");
    await screen.findByRole("heading", { level: 1, name: /Fractopia/ });
    const islands = container.querySelectorAll(".world-map-island");
    expect(islands.length).toBe(7);
    expect(islands.length).toBe(container.querySelectorAll(".isle").length);
    const pins = Array.from(container.querySelectorAll<SVGAElement>(".world-map-pin"));
    expect(pins.length).toBeGreaterThan(100);
    for (const pin of pins) expect(pin.getAttribute("href") ?? "").toMatch(/^\/en\/mathematics\/fractions\/[a-z0-9]+\/[a-z0-9-]+$/);
    const canvas = container.querySelector("svg.world-map-canvas")!;
    const before = canvas.getAttribute("viewBox");
    await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(canvas.getAttribute("viewBox")).not.toBe(before);
    await userEvent.click(screen.getByRole("button", { name: "Whole world" }));
    expect(canvas.getAttribute("viewBox")).toBe(before);
  });

  it("opens a world on its continents only, K first, each with its real subject", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fractions");
    expect(await screen.findByRole("heading", { level: 1, name: /Fractopia/ })).toBeInTheDocument();
    const names = screen.getAllByRole("link").map((l) => l.textContent ?? "");
    const meadow = names.findIndex((n) => n.includes("Crumb Meadow"));
    const shore = names.findIndex((n) => n.includes("Slice Shore"));
    const summit = names.findIndex((n) => n.includes("Sugar Summit"));
    expect(meadow).toBeGreaterThanOrEqual(0);
    expect(meadow).toBeLessThan(shore);
    expect(shore).toBeLessThan(summit);
    expect(screen.getByText("Kindergarten")).toBeInTheDocument();
    expect(document.querySelector('a[href="/en/mathematics/fractions/g1"]')).not.toBeNull();
    expect(screen.queryByText("?????")).toBeNull();
  });

  it("moves an old topic-id address to the readable one", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fr");
    expect(await screen.findByRole("heading", { level: 1, name: /Fractopia/ })).toBeInTheDocument();
    expect(document.querySelector('a[href="/en/mathematics/fractions/g2"]')).not.toBeNull();
  });

  it("opens one page per continent with its countries and neighbouring lands", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fractions/g1");
    expect(await screen.findByRole("heading", { level: 1, name: "Slice Shore" })).toBeInTheDocument();
    expect(screen.queryByText("?????")).toBeNull();
    const names = Array.from(document.querySelectorAll(".atlas-country-name")).map((n) => n.textContent ?? "");
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((n) => n.length > 1)).toBe(true);
    expect(document.querySelector('a[href="/en/mathematics/fractions"]')).not.toBeNull();
    expect(document.querySelector('a[href="/en/mathematics/fractions/k"]')).not.toBeNull();
    expect(document.querySelector('a[href="/en/mathematics/fractions/g2"]')).not.toBeNull();
    expect(screen.getByText(/You will practise/)).toBeInTheDocument();
  });

  it("groups a continent's countries under their skill so the syllabus can be read from the page", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fractions/g1");
    await screen.findByRole("heading", { level: 1, name: "Slice Shore" });
    const skills = Array.from(document.querySelectorAll(".atlas-skill-title")).map((n) => n.textContent ?? "");
    expect(skills.length).toBeGreaterThan(0);
    expect(new Set(skills).size).toBe(skills.length);
    for (const group of Array.from(document.querySelectorAll(".atlas-skill"))) expect(group.querySelectorAll(".atlas-country-name").length).toBeGreaterThan(0);
    // The tile shows only the fictive country name; the real activity is named on its welcome screen.
    expect(document.querySelector(".atlas-country-activity")).toBeNull();
  });

  it("keeps the top bar the only white thing: the map is a galaxy of planets", async () => {
    createChildProfile(window.localStorage, "Alex");
    const { container } = renderAt("/en/mathematics");
    expect(await screen.findByText("Next adventure")).toBeInTheDocument();
    expect(container.querySelectorAll(".world-card").length).toBeGreaterThanOrEqual(10);
    expect(screen.getByRole("link", { name: /Galaxies/ })).toHaveAttribute("href", "/en/");
  });

  it("links each country to an address under its world and continent", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fractions/g1");
    await screen.findByRole("heading", { level: 1, name: "Slice Shore" });
    const hrefs = Array.from(document.querySelectorAll<HTMLAnchorElement>(".atlas-country")).map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) expect(h).toMatch(/^\/en\/mathematics\/fractions\/g1\/[a-z0-9-]+$/);
  });

  it("welcomes a child to a country, then plays its activity inside the world stage", async () => {
    createChildProfile(window.localStorage, "Alex");
    const first = renderAt("/en/mathematics/fractions/g1");
    await screen.findByRole("heading", { level: 1, name: "Slice Shore" });
    const href = document.querySelector<HTMLAnchorElement>(".atlas-country")!.getAttribute("href")!;
    first.unmount();
    const { container } = renderAt(href);
    const play = await screen.findByRole("button", { name: /Let's play/ });
    expect(container.querySelector(".world-stage--bleed")).not.toBeNull();
    expect(container.querySelector("main.atlas-activity-page")).not.toBeNull();
    expect(screen.getByRole("link", { name: /Back to the land/ })).toHaveAttribute("href", "/en/mathematics/fractions/g1");
    await userEvent.click(play);
    await waitFor(() => expect(container.querySelector(".session-bar .session-count")).not.toBeNull());
  });

  it("says so for a country that is not on that continent", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/en/mathematics/fractions/g1/no-such-activity");
    await waitFor(() => expect(screen.getByText("This country is not on the map.")).toBeInTheDocument());
  });

  it("speaks French on /fr", async () => {
    createChildProfile(window.localStorage, "Alex");
    renderAt("/fr/mathematics/fractions");
    expect(await screen.findByText("Crumb Meadow")).toBeInTheDocument();
    expect(screen.getByText("Choisis une terre à explorer")).toBeInTheDocument();
  });

  it("says so for a world or a land that is not on the map", async () => {
    createChildProfile(window.localStorage, "Alex");
    const first = renderAt("/en/mathematics/zzz");
    await waitFor(() => expect(screen.getByText("This world is not on the map.")).toBeInTheDocument());
    first.unmount();
    renderAt("/en/mathematics/fractions/g9");
    await waitFor(() => expect(screen.getByText("This land is not on the map.")).toBeInTheDocument());
  });
});

function Reporter({ outcome }: { outcome: "correct" | "wrong" | null }) {
  useReportOutcome(outcome);
  return <p>activity</p>;
}

function Staged({ outcome }: { outcome: "correct" | "wrong" | null }) {
  return (
    <MemoryRouter initialEntries={["/en/mathematics/g1/fr"]}>
      <Routes>
        <Route
          path="/:lang/*"
          element={
            <WorldStage topic="fr" tier="G1">
              <Reporter outcome={outcome} />
            </WorldStage>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("WorldStage (080)", () => {
  it("dresses an activity in its world and links back to its continent", () => {
    const { container } = render(<Staged outcome={null} />);
    expect(screen.getByText("activity")).toBeInTheDocument();
    expect(container.querySelector(".world-stage")).not.toBeNull();
    expect(screen.getByText(/Slice Shore/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to the land/ })).toHaveAttribute("href", "/en/mathematics/fractions/g1");
  });

  it("makes the mascot cheer on a correct answer and wince on a wrong one", async () => {
    const { container, rerender } = render(<Staged outcome={null} />);
    expect(container.querySelector(".world-mascot.is-cheer")).toBeNull();
    await act(async () => rerender(<Staged outcome="correct" />));
    expect(container.querySelector(".world-mascot.is-cheer")).not.toBeNull();
    await waitFor(() => expect(container.querySelector(".world-mascot.is-cheer")).toBeNull(), { timeout: 3000 });
    await act(async () => rerender(<Staged outcome="wrong" />));
    expect(container.querySelector(".world-mascot.is-oops")).not.toBeNull();
  });

  it("leaves an activity of an unknown topic untouched", () => {
    const { container } = render(
      <MemoryRouter>
        <WorldStage topic="zzz" tier="G1">
          <p>plain</p>
        </WorldStage>
      </MemoryRouter>,
    );
    expect(screen.getByText("plain")).toBeInTheDocument();
    expect(container.querySelector(".world-stage")).toBeNull();
  });
});

describe("AtlasLogbook (080)", () => {
  it("tells parents there is no practice yet", async () => {
    const child = createChildProfile(window.localStorage, "Alex");
    render(
      <MemoryRouter initialEntries={["/en/parent"]}>
        <Routes>
          <Route path="/:lang/*" element={<AtlasLogbook childId={child.id} />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/No practice yet/)).toBeInTheDocument();
  });
});
