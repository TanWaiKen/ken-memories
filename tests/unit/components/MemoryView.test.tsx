import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryView } from "@/components/memory/MemoryView";
import { renderWithI18n } from "../../componentHelpers";

const memory = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "Beach trip",
  date: "2011-06-01",
  datePrecision: "month" as const,
  story: "We built a giant sandcastle.",
  place: "Penang",
  people: ["Mum", "Dad"],
  tags: ["holiday"],
};

const photos = [{ id: "44444444-4444-4444-8444-444444444444", caption: "Sandcastle" }];

describe("MemoryView (FR5.1, FR5.3, NFR3)", () => {
  it("shows the title, date at its precision, age, chapter, place, people, tags and story", () => {
    renderWithI18n(<MemoryView memory={memory} photos={photos} birthDate="2004-01-01" chapterTitle="Primary school" backHref="/play" />);
    expect(screen.getByTestId("memory-title")).toHaveTextContent("Beach trip");
    expect(screen.getByTestId("memory-date")).toHaveTextContent("June 2011");
    expect(screen.getByTestId("memory-age")).toHaveTextContent("Age 7");
    expect(screen.getByText(/Primary school/)).toBeInTheDocument();
    expect(screen.getByTestId("memory-place")).toHaveTextContent("Penang");
    expect(screen.getByTestId("memory-people")).toHaveTextContent("MumDad");
    expect(screen.getByText("#holiday")).toBeInTheDocument();
    expect(screen.getByText("We built a giant sandcastle.")).toBeInTheDocument();
  });

  it("lists thumbnails and opens the full-screen viewer", () => {
    renderWithI18n(<MemoryView memory={memory} photos={photos} birthDate="2004-01-01" chapterTitle={null} backHref="/play" />);
    const thumb = screen.getByAltText("Sandcastle");
    expect(thumb.getAttribute("src")).toContain("/thumb");
    fireEvent.click(screen.getByTestId("memory-gallery-item"));
    expect(screen.getByTestId("lightbox")).toBeInTheDocument();
  });
});
