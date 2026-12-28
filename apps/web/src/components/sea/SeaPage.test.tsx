import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CAPTAIN } from "../../domain/sea/captain.js";
import { firstSea } from "../../domain/sea/seaWorlds.js";
import type { ReviewRecord } from "../../storage/quest.js";
import { ProfilesProvider } from "../../hooks/useProfiles.js";
import { getQuest, updateQuest, type Quest } from "../../storage/quest.js";
import { birthYearForGrade } from "../../testBirthYear.js";
import { allCompetencies } from "../../domain/curriculum/curriculum.js";
import { deriveAtlas } from "../../report/atlasModel.js";
import { SeaPage } from "./SeaPage.js";

// A round is played by a button here: the session itself has its own tests.
let rightAnswers = 10;
vi.mock("../PracticeSession.js", () => ({
  PracticeSession: ({ onComplete, session, timed, review }: { onComplete: (s: { correct: number; total: number }, d: { results: { correct: boolean }[]; helped: boolean }) => void; session?: { questions: unknown[] }; timed?: boolean; review?: boolean }) => {
    const total = session?.questions.length ?? 10;
    const correct = Math.min(rightAnswers, total);
    return (
      <button type="button" onClick={() => onComplete({ correct, total }, { results: Array.from({ length: total }, (_, i) => ({ correct: i < correct })), helped: false })}>
        {`play ${total}${timed ? " timed" : ""}${review ? " review" : ""}`}
      </button>
    );
  },
}));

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
const main = () => document.querySelector<HTMLButtonElement>(".sea-go")!;
const stopsOf = () => [...document.querySelectorAll<HTMLElement>("a[data-stop]:not([data-stop=review])")].map((e) => e.dataset["stop"]!);
const starsShown = () => document.querySelector(".sea-stars span")?.textContent;

beforeEach(() => {
  window.localStorage.clear();
  rightAnswers = 10;
  child = createChildProfile(window.localStorage, "Alex", birthYearForGrade(2)).id;
});

describe("the map (095 FRAME-2)", () => {
  it("shows the sixteen islands with their stars, and starts with the first islander", () => {
    open("/en/mathematics");
    expect(document.querySelectorAll(".sea-isle")).toHaveLength(16);
    expect(screen.getByRole("link", { name: /^Numeria, .*, 0 stars/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Ana needs you on Numeria!");
  });

  it("reaches a game in one tap with the owl's button, and Back follows the trail", async () => {
    const user = userEvent.setup();
    open("/en/mathematics");
    await user.click(main());
    expect(path()).toMatch(/^\/en\/mathematics\/number-sense\/g2\/.+/);
    await user.click(screen.getByRole("button", { name: "browser back" }));
    expect(path()).toBe("/en/mathematics/number-sense/g2");
    await user.click(screen.getByRole("button", { name: "browser back" }));
    expect(path()).toBe("/en/mathematics");
  });

  it("goes back up with the trail to the same entries, not new ones", async () => {
    const user = userEvent.setup();
    open("/en/mathematics");
    await user.click(main());
    await user.click(trail().getByRole("button", { name: "Map" }));
    expect(path()).toBe("/en/mathematics");
    await user.click(screen.getByRole("button", { name: "browser back" }));
    expect(path()).toBe("/en/elsewhere");
  });

  it("asks for a player when nobody is playing", () => {
    window.localStorage.clear();
    open("/en/mathematics", null);
    expect(screen.getByRole("status")).toHaveTextContent(/\w/);
    expect(main()).toHaveTextContent("Choose a player");
  });
});

describe("the captain and the first friend (095 QUEST-1, QUEST-4)", () => {
  it("are made with pictures before the first game", async () => {
    const user = userEvent.setup();
    open("/en/mathematics", null);
    await user.click(screen.getByRole("radio", { name: "Clothes 3" }));
    await user.click(screen.getByRole("radio", { name: "Glasses 2" }));
    await user.click(main());
    await user.click(screen.getByRole("button", { name: /^Mossu/ }));
    await user.click(main());
    expect(getQuest(child)).toMatchObject({ captain: { clothes: 2, glasses: 1 }, friends: ["mossu"], crew: ["mossu"] });
    expect(document.querySelectorAll(".sea-isle")).toHaveLength(16);
  });
});

describe("the island (095 FRAME-3)", () => {
  it("opens on the child's grade, and the grade in the address wins", () => {
    const { unmount } = open("/en/mathematics/number-sense");
    expect(screen.getByRole("combobox")).toHaveValue("G2");
    unmount();
    open("/en/mathematics/number-sense/g4");
    expect(screen.getByRole("combobox")).toHaveValue("G4");
  });

  it("moves an old topic address to the readable one", async () => {
    open("/en/mathematics/fr/g2");
    await waitFor(() => expect(path()).toBe("/en/mathematics/fractions/g2"));
  });

  it("says in words which stops are done, next and still to come", () => {
    open("/en/mathematics/number-sense");
    const first = stopsOf()[0]!;
    act(() => void updateQuest(child, (q) => ({ ...q, stars: { [`G2/${first}`]: 2 } })));
    const states = [...document.querySelectorAll<HTMLElement>("a[data-stop]")].map((e) => [e.dataset["state"], e.getAttribute("aria-label")]);
    expect(states[0]![0]).toBe("done");
    expect(states[0]![1]).toMatch(/2 of 3 stars/);
    expect(states[1]![0]).toBe("current");
    expect(new Set(states.map(([, label]) => label)).size).toBe(states.length);
  });

  it("offers a way back from an address that leads nowhere", async () => {
    const user = userEvent.setup();
    open("/en/mathematics/number-sense/g2/no-such-game");
    await user.click(main());
    expect(path()).toBe("/en/mathematics");
  });
});

describe("a round (095 BUG-1, FRAME-5)", () => {
  it.each([
    [0, 1],
    [1, 1],
    [5, 2],
    [8, 3],
    [10, 3],
  ])("%i right gives %i on the end screen, the counter, the island and after a reload", async (right, stars) => {
    rightAnswers = right;
    const user = userEvent.setup();
    const { unmount } = open("/en/mathematics/number-sense");
    await user.click(main());
    await user.click(screen.getByRole("button", { name: "play 10" }));
    expect(screen.getByRole("heading", { name: `${right} right out of 10` })).toBeInTheDocument();
    expect(starsShown()).toBe(String(stars));
    await user.click(trail().getByRole("button", { name: "Numeria" }));
    expect(screen.getByRole("img", { name: `${stars} of 3 stars` })).toBeInTheDocument();
    unmount();
    open("/en/mathematics", null);
    expect(starsShown()).toBe(String(stars));
  });

  it("goes on to another game, or plays the same one again", async () => {
    const user = userEvent.setup();
    open("/en/mathematics/number-sense");
    await user.click(main());
    const first = path();
    await user.click(screen.getByRole("button", { name: "play 10" }));
    await user.click(screen.getByRole("button", { name: /Play again/ }));
    expect(path()).toBe(first);
    await user.click(screen.getByRole("button", { name: "play 10" }));
    await user.click(screen.getByRole("button", { name: "Next adventure" }));
    expect(path()).not.toBe(first);
    expect(path()).toContain("/number-sense/g2/");
    expect(screen.getByRole("button", { name: "play 10" })).toBeInTheDocument();
  });

  it("makes the whole crew grow when the round finishes a grade (095 QUEST-5)", async () => {
    const user = userEvent.setup();
    const stars: Quest["stars"] = {};
    for (const world of deriveAtlas([], allCompetencies, "en").worlds) {
      const stops = world.continents.find((c) => c.tier === "G2")?.countries ?? [];
      for (const stop of stops.slice(0, world.id === "ns" ? 2 : 3)) stars[`G2/${stop.key}`] = 2;
    }
    open("/en/mathematics/number-sense", { stars, friends: ["tizon", "zwip"], crew: ["tizon", "zwip"] });
    expect(getQuest(child).look).toBe(1);
    await user.click(main());
    await user.click(screen.getByRole("button", { name: "play 10" }));
    expect(screen.getByText("You finished a grade: your crew has grown!")).toBeInTheDocument();
    // The second starter, who joins for the same reason, is among them.
    expect(document.querySelectorAll(".sea-grown svg")).toHaveLength(3);
    expect(getQuest(child).look).toBe(2);
    await user.click(screen.getByRole("button", { name: /Play again/ }));
    await user.click(screen.getByRole("button", { name: "play 10" }));
    expect(document.querySelector(".sea-grown")).toBeNull();
  });

  it("has the timer on the speed island only, until a parent asks for it", async () => {
    const user = userEvent.setup();
    const { unmount } = open("/en/mathematics/number-sense");
    await user.click(main());
    expect(screen.getByRole("button", { name: "play 10" })).toBeInTheDocument();
    act(() => void updateQuest(child, (q) => ({ ...q, timer: true })));
    expect(screen.getByRole("button", { name: "play 10 timed" })).toBeInTheDocument();
    unmount();
    open("/en/mathematics/mental-fluency", { timer: false });
    await user.click(document.querySelector<HTMLElement>("a[data-stop]:not([data-stop=review])")!);
    expect(await screen.findByRole("button", { name: "play 10 timed" })).toBeInTheDocument();
  });
});

describe("the shell horn and the challenge (095 QUEST-2, QUEST-3)", () => {
  /** Two stars on three stops of each helper island, read from the islands themselves. */
  function helpEveryone(): Quest["stars"] {
    const stars: Quest["stars"] = {};
    for (const island of ["number-sense", "place-value", "operations"]) {
      const { unmount } = open(`/en/mathematics/${island}`);
      for (const key of stopsOf().slice(0, 3)) stars[`G2/${key}`] = 2;
      unmount();
    }
    return stars;
  }

  it("gives the piece when the third stop reaches two stars", async () => {
    const user = userEvent.setup();
    const { unmount } = open("/en/mathematics/number-sense");
    const [a, b] = stopsOf();
    unmount();
    open("/en/mathematics/number-sense", { stars: { [`G2/${a}`]: 2, [`G2/${b}`]: 2 } });
    await user.click(main());
    await user.click(screen.getByRole("button", { name: "play 10" }));
    expect(screen.getByText("Ana gives you a shell piece! 1 of 3")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next adventure" }));
    expect(path()).toContain("/place-value/");
  });

  it("keeps the creature a shadow and the challenge shut until the horn is whole", () => {
    open("/en/mathematics/mental-fluency/g2/review");
    expect(document.querySelector(".sea-shadow")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^play/ })).toBeNull();
    expect(main()).toBeInTheDocument();
  });

  it("wins Zwip with six right out of eight", async () => {
    const stars = helpEveryone();
    rightAnswers = 6;
    const user = userEvent.setup();
    open("/en/mathematics", { stars });
    expect(screen.getAllByRole("link", { name: /shell piece won/ })).toHaveLength(3);
    await user.click(main());
    expect(path()).toBe("/en/mathematics/mental-fluency/g2/review");
    await user.click(screen.getByRole("button", { name: "play 8 review" }));
    expect(screen.getByRole("heading", { name: "Zwip joins your crew!" })).toBeInTheDocument();
    expect(getQuest(child).crew).toEqual(["tizon", "zwip"]);
    await user.click(main());
    expect(path()).toBe("/en/collection");
  });

  it("keeps the horn after a lost challenge and names an island to practise", async () => {
    const stars = helpEveryone();
    rightAnswers = 5;
    const user = userEvent.setup();
    open("/en/mathematics/mental-fluency/g2/review", { stars });
    await user.click(screen.getByRole("button", { name: "play 8 review" }));
    expect(screen.getByText("You keep your shell horn.")).toBeInTheDocument();
    expect(getQuest(child).friends).toEqual(["tizon"]);
    const record: ReviewRecord = getQuest(child).reviews[0]!;
    expect(Object.keys(record.byWorld).sort()).toEqual(["fl", "ns", "op", "pv"]);
    await user.click(main());
    expect(path()).toMatch(/\/mathematics\/[a-z-]+\/g2$/);
  });
});
