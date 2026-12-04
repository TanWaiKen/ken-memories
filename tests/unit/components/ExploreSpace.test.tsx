import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExploreSpace } from "@/components/story/ExploreSpace";
import { layoutFrames } from "@/lib/domain/explore";
import type { StorySegment } from "@/lib/domain/story";
import { DEFAULT_LOOK } from "@/lib/domain/themes";
import { renderWithI18n } from "../../componentHelpers";
import { storyMemory } from "../../helpers";

const segment: StorySegment = {
  key: "chapter-c1",
  chapter: { id: "c1", title: "Early years", startYear: 2004, endYear: 2010, color: "#f4a261", theme: "home", coverPhotoId: null, hasBackground: false },
  memories: [storyMemory("m1", "2005-01-01", { title: "First steps" }), storyMemory("m2", "2006-01-01"), storyMemory("m3", "2007-01-01")],
  theme: "home",
  color: "#f4a261",
  startYear: 2004,
  endYear: 2010,
};

function renderSpace(initialX?: number, onOpenMemory = vi.fn(), onExit = vi.fn()) {
  renderWithI18n(
    <ExploreSpace
      segment={segment}
      title="Early years"
      look={DEFAULT_LOOK}
      age={5}
      isLast={false}
      onExit={onExit}
      onOpenMemory={onOpenMemory}
      initialX={initialX}
    />,
  );
  return { onOpenMemory, onExit };
}

describe("ExploreSpace (FR8.3–FR8.6)", () => {
  const layout = layoutFrames(segment.memories.map((m) => m.id));

  it("places one frame per memory in date order", () => {
    renderSpace();
    expect(screen.getAllByTestId("explore-frame").map((el) => el.getAttribute("data-memory-id"))).toEqual(["m1", "m2", "m3"]);
    expect(screen.getByTestId("explore-found")).toHaveTextContent("found 0 of 3");
  });

  it("opens the nearby memory on Enter and counts it as found", () => {
    const { onOpenMemory } = renderSpace(layout.frames[0].x);
    expect(screen.getByTestId("explore-hint")).toHaveTextContent("First steps");
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(onOpenMemory).toHaveBeenCalledWith("m1");
    expect(screen.getByTestId("explore-found")).toHaveTextContent("found 1 of 3");
    expect(screen.getAllByTestId("explore-frame-visited")).toHaveLength(1);
  });

  it("opens a memory when its frame is tapped", () => {
    const { onOpenMemory } = renderSpace();
    fireEvent.click(screen.getAllByTestId("explore-frame")[2]);
    expect(onOpenMemory).toHaveBeenCalledWith("m3");
  });

  it("offers the way on to the next chapter at the right end", () => {
    const { onExit } = renderSpace(layout.exitX);
    fireEvent.click(screen.getByTestId("explore-exit"));
    expect(onExit).toHaveBeenCalledOnce();
    expect(screen.getByTestId("explore-leave")).toHaveAttribute("href", "/timeline");
  });
});
