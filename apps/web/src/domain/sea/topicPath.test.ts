import { describe, expect, it } from "vitest";

import type { AtlasCountry, Stars } from "../../report/atlasModel.js";
import { currentTopic, openStops, topicsOf } from "./topicPath.js";

const stop = (key: string, skillTitle: string, stars: Stars = 0): AtlasCountry => ({
  key,
  activityLabel: key,
  icon: "*",
  skillTitle,
  percentage: null,
  stars,
  path: `/${key}`,
});
const keys = (stops: AtlasCountry[]) => stops.map((s) => s.key);

describe("the island path (097 ISL)", () => {
  it("opens the first topic only on a new save", () => {
    const stops = [stop("a", "one"), stop("b", "one"), stop("c", "two")];
    expect(keys(openStops(stops))).toEqual(["a", "b"]);
    expect(currentTopic(topicsOf(stops))).toBe(0);
  });

  it("opens the next topic when every game has one star", () => {
    expect(keys(openStops([stop("a", "one", 1), stop("b", "one"), stop("c", "two")]))).toEqual(["a", "b"]);
    expect(keys(openStops([stop("a", "one", 1), stop("b", "one", 1), stop("c", "two"), stop("d", "three")]))).toEqual(["a", "b", "c"]);
  });

  it("keeps a game that already has a star, wherever its topic is", () => {
    expect(keys(openStops([stop("a", "one"), stop("b", "two"), stop("c", "two", 3)]))).toEqual(["a", "c"]);
  });

  it("opens everything once every game has a star", () => {
    const stops = [stop("a", "one", 1), stop("b", "two", 2)];
    expect(keys(openStops(stops))).toEqual(["a", "b"]);
    expect(currentTopic(topicsOf(stops))).toBe(-1);
  });

  it("has nothing to open on an empty grade", () => {
    expect(openStops([])).toEqual([]);
  });
});
