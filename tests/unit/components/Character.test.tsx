import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Character } from "@/components/story/Character";
import { DEFAULT_LOOK } from "@/lib/domain/themes";

describe("Character (FR8.2, NFR4)", () => {
  it.each([
    [3, "toddler"],
    [9, "child"],
    [15, "teen"],
    [20, "adult"],
  ])("draws the right life stage for age %i", (age, stage) => {
    render(<Character age={age} look={DEFAULT_LOOK} />);
    expect(screen.getByTestId("character")).toHaveAttribute("data-stage", stage);
  });

  it("swings its arms and legs while walking", () => {
    render(<Character age={20} look={DEFAULT_LOOK} walking />);
    expect(screen.getByTestId("character")).toHaveAttribute("data-walking", "true");
  });

  it("does not animate the walk when reduced motion is requested", () => {
    render(<Character age={20} look={DEFAULT_LOOK} walking reducedMotion />);
    expect(screen.getByTestId("character")).toHaveAttribute("data-walking", "false");
  });

  it("uses the colours from the chosen look", () => {
    const look = { ...DEFAULT_LOOK, outfitColor: "#123456" };
    const { container } = render(<Character age={20} look={look} />);
    expect(container.querySelector('[fill="#123456"]')).not.toBeNull();
  });
});
