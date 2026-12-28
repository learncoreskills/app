import { createChildProfile } from "@learncoreskills/profiles";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_CAPTAIN } from "../../domain/sea/captain.js";
import { firstSea } from "../../domain/sea/seaWorlds.js";
import { creatures } from "../../domain/sea/creatures.js";
import { skillsFrameworkDomains } from "../../domain/curriculum/skillsFramework.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { getQuest, updateQuest, type Quest } from "../../storage/quest.js";
import { birthYearForGrade } from "../../testBirthYear.js";
import { SeaHomePage } from "./SeaHomePage.js";
import { SeaPage } from "./SeaPage.js";

function Probe() {
  const navigate = useNavigate();
  return (
    <>
      <span data-testid="path">{useLocation().pathname}</span>
      <button type="button" onClick={() => navigate(-1)}>
        browser back
      </button>
    </>
  );
}
const Collection = () => <SeaHomePage screen="collection" card={useParams().card} />;
function Sea() {
  const { a, b, c } = useParams();
  return <SeaPage sea={firstSea()} world={a} grade={b} activity={c} />;
}

let child = "";
function open(path: string, quest: Partial<Quest> | null = {}) {
  if (quest !== null) updateQuest(child, (q) => ({ ...q, captain: DEFAULT_CAPTAIN, friends: ["tizon"], crew: ["tizon"], backfilled: true, ...quest }));
  return render(
    <MemoryRouter initialEntries={["/en/elsewhere", path]} initialIndex={1}>
      <ProfilesProvider>
        <Routes>
          <Route path="/:lang/" element={<SeaHomePage screen="home" />} />
          <Route path="/:lang/collection/:card?" element={<Collection />} />
          <Route path="/:lang/mathematics/:a?/:b?/:c?" element={<Sea />} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
        <Probe />
      </ProfilesProvider>
    </MemoryRouter>,
  );
}
const path = () => screen.getByTestId("path").textContent;
const trail = () => within(screen.getByRole("navigation", { name: "Where you are" }));
const owl = () => screen.getByRole("status");
const main = () => document.querySelector<HTMLButtonElement>(".sea-go")!;

beforeEach(() => {
  window.localStorage.clear();
  child = createChildProfile(window.localStorage, "Alex", birthYearForGrade(2)).id;
});

describe("the main page (096)", () => {
  it("shows mathematics as an open sea and every other subject in the mist", async () => {
    const user = userEvent.setup();
    open("/en/");
    expect(screen.getByRole("heading", { level: 1, name: "Where shall we sail?" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /The Math Sea/ })).toHaveAttribute("href", "/en/mathematics");
    expect(document.querySelectorAll(".sea-mist")).toHaveLength(skillsFrameworkDomains.length - 1);
    await user.click(screen.getByRole("button", { name: "Science, coming later" }));
    expect(owl()).toHaveTextContent("Science: this sea is still in the mist.");
    expect(path()).toBe("/en/");
  });

  it("opens the map with the yellow button, and the trail goes back to the same page", async () => {
    const user = userEvent.setup();
    open("/en/");
    await user.click(main());
    expect(path()).toBe("/en/mathematics");
    await user.click(trail().getByRole("button", { name: "Home" }));
    expect(path()).toBe("/en/");
    await user.click(screen.getByRole("button", { name: "browser back" }));
    expect(path()).toBe("/en/elsewhere");
  });

  it("is in French on the French address", () => {
    open("/fr/");
    expect(screen.getByRole("heading", { level: 1, name: "Où allons-nous ?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sciences, pour plus tard" })).toBeInTheDocument();
  });

  it("starts with the captain for a child who has none, then shows the seas", async () => {
    const user = userEvent.setup();
    open("/en/", null);
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Yes!" }));
    expect(screen.getByRole("heading", { level: 1, name: "Where shall we sail?" })).toBeInTheDocument();
    expect(getQuest(child).crew).toHaveLength(1);
  });
});

describe("the collection (096)", () => {
  it("is one tap from the main page and shows friends by name, the others as shadows", async () => {
    const user = userEvent.setup();
    open("/en/", { friends: ["tizon", "zwip"], crew: ["tizon"] });
    await user.click(screen.getByRole("link", { name: /My collection.*2 friends/ }));
    expect(path()).toBe("/en/collection");
    expect(document.querySelectorAll("[data-creature]")).toHaveLength(creatures().length);
    expect(screen.getByRole("link", { name: /Tizon.*On board/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Zwip.*Resting/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "First friends" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "The Math Sea" })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-creature] .sea-shadow")).toHaveLength(2);
    expect(screen.queryByText("Plouf")).toBeNull();
  });

  it("shows the six looks of a friend, the one it has now, and how to get the others", async () => {
    const user = userEvent.setup();
    open("/en/collection/tizon", { look: 3 });
    const looks = within(screen.getByRole("heading", { name: "How Tizon grows" }).parentElement!).getAllByRole("button");
    expect(looks.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Look 1 of 6, already seen",
      "Look 2 of 6, already seen",
      "Look 3 of 6, now",
      "Look 4 of 6, after 3 finished grades",
      "Look 5 of 6, after 4 finished grades",
      "Look 6 of 6, after 5 finished grades",
    ]);
    expect(looks[2]).toHaveAttribute("aria-current", "step");
    expect(looks[2]).toHaveAttribute("aria-pressed", "true");
    const portrait = () => document.querySelector(".sea-portrait")!.innerHTML;
    const now = portrait();
    await user.click(looks[5]!);
    expect(owl()).toHaveTextContent("Finish 5 grades in all, and Tizon will look like this!");
    expect(portrait()).not.toBe(now);
    await user.click(looks[0]!);
    expect(owl()).toHaveTextContent("Tizon looked like this before.");
    await user.click(looks[2]!);
    expect(owl()).toHaveTextContent("Tizon takes away one wrong answer.");
    expect(portrait()).toBe(now);
  });

  it("opens a friend's page, where it comes aboard or rests", async () => {
    const user = userEvent.setup();
    open("/en/collection", { friends: ["tizon", "zwip"], crew: ["tizon"] });
    await user.click(screen.getByRole("link", { name: /Zwip/ }));
    expect(path()).toBe("/en/collection/zwip");
    expect(owl()).toHaveTextContent("Zwip adds 10 seconds in speed games.");
    expect(screen.getByText("Zoomia")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Come aboard!" }));
    expect(getQuest(child).crew).toEqual(["tizon", "zwip"]);
    await user.click(screen.getByRole("button", { name: "Have a rest" }));
    expect(getQuest(child).crew).toEqual(["tizon"]);
    await user.click(trail().getByRole("button", { name: "My collection" }));
    expect(path()).toBe("/en/collection");
  });

  it("keeps at least one friend on board", async () => {
    const user = userEvent.setup();
    open("/en/collection/tizon");
    await user.click(screen.getByRole("button", { name: "Have a rest" }));
    expect(owl()).toHaveTextContent("Somebody has to stay on board with you!");
    expect(getQuest(child).crew).toEqual(["tizon"]);
  });

  it("does not name a creature nobody met, and says how to meet it", async () => {
    const user = userEvent.setup();
    open("/en/collection/zwip");
    expect(screen.getByRole("heading", { level: 1, name: "Who is it?" })).toBeInTheDocument();
    expect(screen.queryByText("Zwip")).toBeNull();
    expect(owl()).toHaveTextContent("This one lives on Zoomia and comes out for the shell horn.");
    await user.click(screen.getByRole("button", { name: "Sail there" }));
    expect(path()).toBe("/en/mathematics/mental-fluency");
  });

  it("says how the other starters join, and leads to the map", async () => {
    const user = userEvent.setup();
    open("/en/collection/plouf");
    expect(owl()).toHaveTextContent("Win two stars in three games on every island of a grade");
    expect(await screen.findByText(/Islands finished: 0 of \d+/)).toBeInTheDocument();
    await user.click(main());
    expect(path()).toBe("/en/mathematics");
  });

  it("changes the captain's look and comes back", async () => {
    const user = userEvent.setup();
    open("/en/collection");
    await user.click(screen.getByRole("link", { name: /Captain/ }));
    expect(path()).toBe("/en/collection/captain");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(path()).toBe("/en/collection");
  });

  it("answers an unknown address with a way back", async () => {
    const user = userEvent.setup();
    open("/en/collection/nobody");
    await user.click(main());
    expect(path()).toBe("/en/collection");
  });

  it("asks who is playing when nobody is", () => {
    window.localStorage.clear();
    open("/en/collection", null);
    expect(owl()).toHaveTextContent("Who is sailing today?");
  });
});

describe("addresses from before (095)", () => {
  it.each([
    ["/en/mathematics/crew", "/en/collection"],
    ["/en/mathematics/captain", "/en/collection/captain"],
  ])("%s moves to %s", (from, to) => {
    open(from);
    expect(path()).toBe(to);
  });

  it("goes back to the island the collection was opened from", async () => {
    const user = userEvent.setup();
    open("/en/mathematics/number-sense");
    await user.click(screen.getByRole("button", { name: "Open my collection" }));
    expect(path()).toBe("/en/collection");
    await user.click(screen.getByRole("button", { name: "browser back" }));
    expect(path()).toBe("/en/mathematics/number-sense");
  });
});
