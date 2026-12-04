import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TitleScreen } from "@/components/story/TitleScreen";
import { DEFAULT_LOOK } from "@/lib/domain/themes";
import { renderWithI18n } from "../../componentHelpers";

function renderTitle(memoryCount = 3) {
  renderWithI18n(<TitleScreen displayName="Ken" birthDate="2004-01-01" look={DEFAULT_LOOK} memoryCount={memoryCount} chapterCount={2} />);
}

describe("TitleScreen (FR2.1, FR2.6)", () => {
  it("shows the name, birth date and Start from birth, without Continue when nothing is saved", () => {
    renderTitle();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ken");
    expect(screen.getByText("Born 1 January 2004")).toBeInTheDocument();
    expect(screen.getByTestId("title-start")).toHaveAttribute("href", "/play");
    expect(screen.queryByTestId("title-continue")).toBeNull();
  });

  it("offers Continue at the last memory viewed in this browser", () => {
    window.localStorage.setItem("klm:lastMemory", JSON.stringify({ id: "m-42", title: "Beach trip" }));
    renderTitle();
    const link = screen.getByTestId("title-continue");
    expect(link).toHaveAttribute("href", "/play?memory=m-42");
    expect(link).toHaveTextContent("Beach trip");
  });

  it("shows the friendly empty state with a link to the Studio when there are no memories", () => {
    renderTitle(0);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByTestId("empty-state-cta").getAttribute("href")).toContain("/studio");
  });
});
