import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Lightbox } from "@/components/gallery/Lightbox";
import { renderWithI18n } from "../../componentHelpers";

const photos = [
  { id: "11111111-1111-4111-8111-111111111111", caption: "At the beach" },
  { id: "22222222-2222-4222-8222-222222222222", caption: "" },
];

function renderLightbox(index = 0) {
  const onClose = vi.fn();
  const onIndexChange = vi.fn();
  renderWithI18n(<Lightbox photos={photos} index={index} fallbackAlt="Beach trip" onClose={onClose} onIndexChange={onIndexChange} />);
  return { onClose, onIndexChange };
}

describe("Lightbox (FR5.2, NFR4)", () => {
  it("closes on Escape", () => {
    const { onClose } = renderLightbox();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("moves with the arrow keys and stops at the ends", () => {
    const { onIndexChange } = renderLightbox(0);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(onIndexChange).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it("shows the caption and uses the memory title as alt text when there is none", () => {
    renderLightbox(0);
    expect(screen.getByTestId("lightbox-caption")).toHaveTextContent("At the beach");
    expect(screen.getByTestId("lightbox-image")).toHaveAttribute("alt", "At the beach");
  });

  it("falls back to the memory title for alt text and loads the display copy", () => {
    renderLightbox(1);
    const image = screen.getByTestId("lightbox-image");
    expect(image).toHaveAttribute("alt", "Beach trip");
    expect(image.getAttribute("src")).toContain("/display");
  });
});
