import { describe, expect, it } from "vitest";

import { dropOldCookies } from "./dropOldCookies.js";

describe("dropOldCookies", () => {
  it("removes the old Google cookies and stored values, and nothing else", () => {
    document.cookie = "_ga=GA1.1.1; path=/";
    document.cookie = "_ga_ABC=GS1; path=/";
    document.cookie = "FCCDCF=x; path=/";
    document.cookie = "keep=1; path=/";
    localStorage.setItem("google_experiment_mod", "1");
    localStorage.setItem("lcs.keep", "1");
    dropOldCookies();
    expect(document.cookie).toBe("keep=1");
    expect(localStorage.getItem("google_experiment_mod")).toBeNull();
    expect(localStorage.getItem("lcs.keep")).toBe("1");
  });
});
