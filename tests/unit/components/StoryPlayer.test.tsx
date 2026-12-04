import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import type { StoryChapter } from "@/lib/domain/story";
import { DEFAULT_LOOK } from "@/lib/domain/themes";
import { renderWithI18n } from "../../componentHelpers";
import { storyMemory } from "../../helpers";

const chapters: StoryChapter[] = [
  { id: "c1", title: "Early years", startYear: 2004, endYear: 2010, color: "#f4a261", theme: "home", coverPhotoId: null, hasBackground: false },
  { id: "c2", title: "Primary school", startYear: 2011, endYear: 2016, color: "#e9c46a", theme: "school", coverPhotoId: null, hasBackground: false },
];

const memories = [
  storyMemory("a", "2005-03-01", { title: "First steps" }),
  storyMemory("b", "2008-07-01", { title: "Beach trip" }),
  storyMemory("c", "2012-09-01", { title: "New school" }),
];

function renderPlayer(start?: { memory?: string; step?: number }) {
  return renderWithI18n(
    <StoryPlayer
      profile={{ displayName: "Ken", birthDate: "2004-01-01", look: DEFAULT_LOOK }}
      chapters={chapters}
      memories={memories}
      start={start}
      today="2026-11-30"
    />,
  );
}

function press(key: string) {
  act(() => {
    fireEvent.keyDown(window, { key });
    fireEvent.keyUp(window, { key });
  });
}

describe("StoryPlayer (FR2.2, FR8.1)", () => {
  it("walks to the next memory scene when the right arrow is pressed", () => {
    renderPlayer({ memory: "a" });
    expect(screen.getByTestId("story-memory-title")).toHaveTextContent("First steps");
    press("ArrowRight");
    expect(screen.getByTestId("story-memory-title")).toHaveTextContent("Beach trip");
    press("ArrowLeft");
    expect(screen.getByTestId("story-memory-title")).toHaveTextContent("First steps");
  });

  it("stays on the first step when stepping back, with Back disabled", () => {
    renderPlayer();
    expect(screen.getByTestId("story-step")).toHaveTextContent("Step 1 of 8");
    expect(screen.getByTestId("chapter-card")).toHaveTextContent("Early years");
    expect(screen.getByTestId("story-back")).toBeDisabled();
    press("ArrowLeft");
    expect(screen.getByTestId("story-step")).toHaveTextContent("Step 1 of 8");
  });

  it("shows the end screen after the last step and goes no further", () => {
    renderPlayer({ memory: "c" });
    press("ArrowRight"); // explore space of the last chapter
    expect(screen.getByTestId("explore-space")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("story-forward"));
    expect(screen.getByTestId("story-end")).toBeInTheDocument();
    expect(screen.getByTestId("story-forward")).toBeDisabled();
    press("ArrowRight");
    expect(screen.getByTestId("story-step")).toHaveTextContent("Step 8 of 8");
  });

  it("shows the age counter for the memory on screen", () => {
    renderPlayer({ memory: "c" });
    expect(screen.getByTestId("age-counter")).toHaveTextContent("Age 8 · 2012");
  });
});
