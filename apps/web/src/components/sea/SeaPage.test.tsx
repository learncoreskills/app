import { createChildProfile } from "@learncoreskills/profiles";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CAPTAIN } from "../../domain/sea/captain.js";
import { firstSea } from "../../domain/sea/seaWorlds.js";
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
/** Every game of an island at a grade, in the mist or not. */
let atlas: ReturnType<typeof deriveAtlas>; // the same for every test: an empty save
const gamesAt = (world: string, tier = "G2") =>
  (atlas ??= deriveAtlas([], allCompetencies, "en")).worlds.find((w) => w.id === world)!.continents.find((c) => c.tier === tier)!.countries;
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
    expect(screen.getByRole("status")).toHaveTextContent(/Shall we play .+, on Numeria\?/);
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

  it("lets a guest in, captain first (100 FR-001)", () => {
    window.localStorage.clear();
    open("/en/mathematics", null);
    expect(main()).toHaveTextContent("Done");
  });
});

describe("the captain (095 QUEST-1)", () => {
  it("is made with pictures before the first game", async () => {
    const user = userEvent.setup();
    open("/en/mathematics", null);
    await user.click(screen.getByRole("tab", { name: "Clothes" }));
    await user.click(screen.getByRole("radio", { name: "Clothes 3" }));
    await user.click(screen.getByRole("tab", { name: "Glasses" }));
    await user.click(screen.getByRole("radio", { name: "Glasses 2" }));
    await user.click(main());
    expect(getQuest(child)).toMatchObject({ captain: { clothes: 2, glasses: 1 }, friends: [], crew: [] });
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

describe("the mist (097 ISL)", () => {
  const firstTopic = () => gamesAt("ns").filter((s) => s.skillTitle === gamesAt("ns")[0]!.skillTitle).map((s) => s.key);

  it("shows only the first topic on a new save, with nothing to read about the others", () => {
    open("/en/mathematics/number-sense");
    expect(stopsOf()).toEqual(firstTopic());
    expect(document.querySelectorAll(".sea-stop--mist")).toHaveLength(gamesAt("ns").length - firstTopic().length);
    expect(document.querySelectorAll("h2")).toHaveLength(1);
    expect(screen.queryByText(gamesAt("ns").at(-1)!.activityLabel)).toBeNull();
  });

  it("opens the next topic with one star on each game", () => {
    const stars = Object.fromEntries(firstTopic().map((key) => [`G2/${key}`, 1 as const]));
    open("/en/mathematics/number-sense", { stars });
    expect(stopsOf().length).toBeGreaterThan(firstTopic().length);
    expect(document.querySelectorAll("h2")).toHaveLength(2);
    expect(document.querySelector(".sea-stop--fresh")).toBeInTheDocument();
  });

  it("keeps a game with a star, and plays a hidden one from its address", () => {
    const last = gamesAt("ns").at(-1)!;
    const { unmount } = open("/en/mathematics/number-sense", { stars: { [`G2/${last.key}`]: 3 } });
    expect(stopsOf()).toContain(last.key);
    unmount();
    open(`/en${gamesAt("ns").at(-2)!.path}`);
    expect(screen.getByRole("button", { name: "play 10" })).toBeInTheDocument();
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

  it("finds no friend with the first finished game on an island with maternelle games", async () => {
    const user = userEvent.setup();
    open("/en/mathematics/number-sense", { stars: {}, friends: [], crew: [] });
    await user.click(main());
    await user.click(screen.getByRole("button", { name: "play 10" }));
    expect(await screen.findByRole("button", { name: "Next adventure" })).toBeInTheDocument();
    expect(screen.queryByText("You found Tizon!")).not.toBeInTheDocument();
    expect(getQuest(child)).toMatchObject({ friends: [], crew: [] });
  });

  it("grows the friend with the last star, to the step of the grade", async () => {
    const games = gamesAt("ns");
    const stars: Quest["stars"] = Object.fromEntries(games.map((s, i) => [`G2/${s.key}`, i === 0 ? 2 : 3]));
    const user = userEvent.setup();
    open("/en/mathematics/number-sense", { stars, friends: [], crew: [] });
    expect(screen.getByText(`${games.length * 3 - 1} of ${games.length * 3} stars`)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 star and this keepsake is yours!");
    await user.click(main());
    await user.click(screen.getByRole("button", { name: "play 10" }));
    await waitFor(() => expect(getQuest(child)).toMatchObject({ friends: ["tizon"], crew: ["tizon"], friendLooks: { tizon: 3 } }));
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

describe("the friend on the island (097 PROG)", () => {
  it("is a shadow that fills with every star, with one place per keepsake", () => {
    const { unmount } = open("/en/mathematics/number-sense", { friends: [], crew: [] });
    const fill = () => document.querySelector<HTMLElement>(".sea-fill")!.style.getPropertyValue("--clip");
    expect(fill()).toBe("100%");
    const topics = new Set(gamesAt("ns").map((s) => s.skillTitle)).size;
    expect(document.querySelectorAll(".sea-friend .sea-keepsake")).toHaveLength(topics);
    act(() => void updateQuest(child, (q) => ({ ...q, stars: { [`G2/${gamesAt("ns")[0]!.key}`]: 1 } })));
    expect(fill()).not.toBe("100%");
    unmount();
  });
});
