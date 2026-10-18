import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { Art, artLabelKey, parseArtKey } from "../src/art/index.js";

describe("parseArtKey", () => {
  it("parses families, stretch, near-miss, rotation and fill", () => {
    expect(parseArtKey("shape:rect:wide")).toMatchObject({ family: "shape", name: "rect", stretch: "wide", near: false });
    expect(parseArtKey("shape:triangle:near:r180")).toMatchObject({ near: true, rotation: 180 });
    expect(parseArtKey("solid:cone")).toEqual({ family: "solid", name: "cone" });
    expect(parseArtKey("vessel:tall:f60")).toEqual({ family: "vessel", name: "tall", fill: 60 });
    expect(parseArtKey("char:bear")).toEqual({ family: "char", name: "bear" });
    expect(parseArtKey("balance:left")).toEqual({ family: "balance", name: "left" });
  });

  it("rejects unknown keys", () => {
    expect(parseArtKey("shape:blob")).toBeNull();
    expect(parseArtKey("shape:rect:spin")).toBeNull();
    expect(parseArtKey("nope")).toBeNull();
    expect(artLabelKey("nope")).toBeNull();
  });
});

describe("Art", () => {
  it("renders an svg with a translated aria-label and no visible text", () => {
    const { container } = render(<Art art="solid:cone" />);
    const svg = screen.getByRole("img", { name: "cone" });
    expect(svg.tagName.toLowerCase()).toBe("svg");
    expect(container.querySelector("text")).toBeNull();
    expect(svg.textContent).toBe("");
  });

  it("names the near-miss variant differently from the exact shape", () => {
    render(
      <>
        <Art art="shape:circle" />
        <Art art="shape:circle:near" />
      </>,
    );
    expect(screen.getByRole("img", { name: "circle" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "circle (nearly)" })).toBeInTheDocument();
  });

  it("uses the French name on a /fr route", () => {
    render(
      <MemoryRouter initialEntries={["/fr/x"]}>
        <Routes>
          <Route path="/:lang/x" element={<Art art="solid:sphere" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole("img", { name: "sphère" })).toBeInTheDocument();
  });

  it("can be decorative, applies rotation and stretch, draws vessel fill, and ignores unknown keys", () => {
    const { container } = render(
      <>
        <Art art="shape:rect:wide:r90" decorative />
        <Art art="vessel:tall:f50" />
        <Art art="balance:right" />
        <Art art="char:robot" />
        <Art art="bogus" />
      </>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(4);
    const first = container.querySelector("svg")!;
    expect(first).toHaveAttribute("aria-hidden", "true");
    expect(first.innerHTML).toContain("rotate(90 50 50)");
    expect(first.innerHTML).toContain("scale(1 0.62)");
    expect(container.querySelector('svg[data-art="vessel:tall:f50"] rect[fill^="url"]')).not.toBeNull();
  });

  it("renders every shape, solid, vessel, balance and character key", () => {
    const keys = [
      ...["circle", "oval", "square", "rect", "triangle", "diamond", "pentagon", "hexagon", "star"].flatMap((n) => [`shape:${n}`, `shape:${n}:near`, `shape:${n}:tall`]),
      ...["sphere", "cube", "cone", "cylinder", "pyramid", "cuboid"].map((n) => `solid:${n}`),
      ...["tall", "short", "wide", "narrow"].map((n) => `vessel:${n}:f40`),
      ...["level", "left", "right"].map((n) => `balance:${n}`),
      ...["bear", "rabbit", "cat", "dog", "robot"].map((n) => `char:${n}`),
      ...["feather", "mouse", "apple", "cat", "bike", "car", "elephant", "ship", "balloon", "rock"].map((n) => `thing:${n}`),
    ];
    const { container } = render(<>{keys.map((k) => <Art key={k} art={k} />)}</>);
    expect(container.querySelectorAll("svg")).toHaveLength(keys.length);
  });
});
