import { describe, expect, it } from "vitest";

import {
  endScreenActions,
  navContext,
  positionFromPath,
  primaryAction,
  type NavCurriculum,
  type PagePosition,
} from "./navContext.js";
import type { SkillsFrameworkTier } from "./skillsFrameworkSkills.js";

// ns exists K..G6; fr only G2..G6 (so it is missing at K and G1); op only at G1.
const TOPICS: Record<string, string[]> = {
  K: ["ns"],
  G1: ["ns", "op"],
  G2: ["ns", "fr"],
  G3: ["ns", "fr"],
  G4: ["ns", "fr"],
  G5: ["ns", "fr"],
  G6: ["ns", "fr"],
};

const curriculum: NavCurriculum = {
  topicIdsForTier: (tier) => TOPICS[tier] ?? [],
  skillsForTier: (tier) =>
    tier === "G2"
      ? [
          { slug: "count", topic: "ns", activitySlugs: ["a1", "a2"] },
          { slug: "order", topic: "ns", activitySlugs: ["b1"] },
          { slug: "halves", topic: "fr", activitySlugs: ["c1"] },
        ]
      : tier === "G6"
        ? [{ slug: "only", topic: "fr", activitySlugs: ["z1"] }]
        : [],
};

function at(path: string): PagePosition {
  const position = positionFromPath(path, (id) => ["ns", "op", "fr"].includes(id));
  if (position === undefined) throw new Error(`no position for ${path}`);
  return position;
}

const kinds = (position: PagePosition) => endScreenActions(position, curriculum).map((a) => a.kind);

describe("positionFromPath", () => {
  it("reads each of the five page levels", () => {
    expect(at("/mathematics/g2").view).toBe("grade");
    expect(at("/mathematics/g2/ns").view).toBe("topic");
    expect(at("/mathematics/g2/ns/count").view).toBe("skill");
    expect(at("/mathematics/g2/ns/count/activities").view).toBe("activities");
    expect(at("/mathematics/g2/ns/activities").view).toBe("activities");
    expect(at("/mathematics/g2/ns/count/activities/a1")).toMatchObject({ view: "activity", activity: "a1", skill: "count" });
  });

  it("falls back to the grade page for an unknown topic and rejects non-mathematics paths", () => {
    expect(at("/mathematics/g2/zzz/count").view).toBe("grade");
    expect(positionFromPath("/reading/g2")).toBeUndefined();
    expect(positionFromPath("/mathematics/g9")).toBeUndefined();
    expect(positionFromPath("/mathematics")).toBeUndefined();
  });
});

describe("navContext.parent", () => {
  it.each([
    ["/mathematics/g2", "/", "home"],
    ["/mathematics/g2/ns", "/mathematics/g2", "grade"],
    ["/mathematics/g2/ns/count", "/mathematics/g2/ns", "topic"],
    ["/mathematics/g2/ns/activities", "/mathematics/g2/ns", "topic"],
    ["/mathematics/g2/ns/count/activities", "/mathematics/g2/ns/count", "skill"],
    ["/mathematics/g2/ns/count/activities/a1", "/mathematics/g2/ns/count/activities", "activities"],
  ])("%s -> %s", (path, parent, view) => {
    expect(navContext(at(path), curriculum).parent).toEqual({ path: parent, view });
  });
});

describe("navContext levels", () => {
  it("keeps the topic at the adjacent level", () => {
    const ctx = navContext(at("/mathematics/g2/ns/count"), curriculum);
    expect(ctx.easierLevel).toEqual({ disabled: false, grade: "G1", to: "/mathematics/g1/ns" });
    expect(ctx.harderLevel).toEqual({ disabled: false, grade: "G3", to: "/mathematics/g3/ns" });
  });

  it("disables (never hides) a direction where the topic is missing", () => {
    const ctx = navContext(at("/mathematics/g2/fr"), curriculum);
    expect(ctx.easierLevel).toEqual({ disabled: true, reason: "topic-missing" });
    expect(ctx.harderLevel.disabled).toBe(false);
    expect(navContext(at("/mathematics/g1/op"), curriculum).harderLevel).toEqual({ disabled: true, reason: "topic-missing" });
  });

  it("disables easier at K and harder at G6", () => {
    expect(navContext(at("/mathematics/k/ns"), curriculum).easierLevel).toEqual({ disabled: true, reason: "first-level" });
    expect(navContext(at("/mathematics/g6/ns"), curriculum).harderLevel).toEqual({ disabled: true, reason: "last-level" });
  });

  it("lists the level's topics in order with the current one marked", () => {
    const { topicsAtLevel } = navContext(at("/mathematics/g2/fr"), curriculum);
    expect(topicsAtLevel).toEqual([
      { id: "ns", to: "/mathematics/g2/ns", current: false },
      { id: "fr", to: "/mathematics/g2/fr", current: true },
    ]);
  });

  it("lists the topic's other skills as sibling links", () => {
    expect(navContext(at("/mathematics/g2/ns/count"), curriculum).siblingSkills).toEqual([
      { slug: "order", to: "/mathematics/g2/ns/order" },
    ]);
    expect(navContext(at("/mathematics/g2"), curriculum).siblingSkills).toEqual([]);
  });
});

describe("endScreenActions", () => {
  it("offers next activity first, then harder level and another topic", () => {
    const actions = endScreenActions(at("/mathematics/g2/ns/count/activities/a1"), curriculum);
    expect(actions.map((a) => a.kind)).toEqual(["nextActivity", "nextSkill", "harderLevel", "anotherTopic", "playAgain", "backToList"]);
    expect(primaryAction(actions)?.kind).toBe("nextActivity");
    expect(actions[0]!.to).toBe("/mathematics/g2/ns/count/activities/a2");
    expect(actions.find((a) => a.kind === "backToList")!.to).toBe("/mathematics/g2/ns/count/activities");
  });

  it("drops next activity when the activity is the only one of its skill", () => {
    const actions = endScreenActions(at("/mathematics/g2/ns/order/activities/b1"), curriculum);
    expect(actions.map((a) => a.kind)).not.toContain("nextActivity");
    expect(actions.map((a) => a.kind)).not.toContain("nextSkill"); // last skill of the topic
    expect(primaryAction(actions)?.kind).toBe("anotherTopic");
  });

  it("drops next skill on the last skill of a topic, and another topic on the last topic of a level", () => {
    const lastTopic = kinds(at("/mathematics/g2/fr/halves/activities/c1"));
    expect(lastTopic).not.toContain("nextSkill");
    expect(lastTopic).not.toContain("anotherTopic");
    expect(primaryAction(endScreenActions(at("/mathematics/g2/fr/halves/activities/c1"), curriculum))?.kind).toBe("playAgain");
  });

  it("offers harder level only where the topic exists at the next grade", () => {
    expect(kinds(at("/mathematics/g1/op/x/activities/y"))).not.toContain("harderLevel");
    expect(kinds(at("/mathematics/g6/fr/only/activities/z1"))).not.toContain("harderLevel");
    expect(kinds(at("/mathematics/k/ns/x/activities/y"))).toContain("harderLevel");
  });

  it("always has play again and back to list", () => {
    for (const path of ["/mathematics/g6/fr/only/activities/z1", "/mathematics/g2/ns/count/activities/a2"]) {
      expect(kinds(at(path))).toEqual(expect.arrayContaining(["playAgain", "backToList"]));
    }
  });

  it("falls back to the parent for unknown skills and non-activity pages", () => {
    const unknown = endScreenActions(at("/mathematics/g2/ns/ghost/activities/q"), curriculum);
    expect(unknown.map((a) => a.kind)).not.toContain("nextActivity");
    expect(unknown.find((a) => a.kind === "backToList")!.to).toBe("/mathematics/g2/ns/ghost/activities");
    const grade = endScreenActions(at("/mathematics/g2"), curriculum);
    expect(grade).toEqual([expect.objectContaining({ kind: "backToList", to: "/" })]);
    expect(primaryAction([])).toBeUndefined();
  });

  it("every action has an icon and a label key", () => {
    for (const action of endScreenActions(at("/mathematics/g2/ns/count/activities/a1"), curriculum)) {
      expect(action.icon).not.toBe("");
      expect(action.labelKey).toMatch(/^endScreen\./);
    }
  });
});

describe("live curriculum default", () => {
  it("works without an injected curriculum (empty before the subject loads)", () => {
    const tier: SkillsFrameworkTier = "G1";
    const ctx = navContext({ grade: tier, topic: null, skill: null, activity: null, view: "grade" });
    expect(ctx.parent.path).toBe("/");
    expect(Array.isArray(ctx.topicsAtLevel)).toBe(true);
  });
});
