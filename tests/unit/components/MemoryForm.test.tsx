import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryForm } from "@/components/studio/MemoryForm";
import { renderWithI18n } from "../../componentHelpers";

function renderForm(onCreate = vi.fn(async () => ({ ok: true as const, data: { id: "x" } }))) {
  renderWithI18n(
    <MemoryForm
      mode="create"
      birthDate="2004-01-01"
      today="2026-11-30"
      suggestions={{ places: ["Penang"], people: ["Mum"], tags: [] }}
      onCreate={onCreate}
    />,
  );
  return onCreate;
}

describe("MemoryForm (FR6.3, FR6.6, FR6.7)", () => {
  it("shows the title-required error next to the field and does not save", () => {
    const onCreate = renderForm();
    fireEvent.change(screen.getByTestId("memory-form-date"), { target: { value: "2011-06-12" } });
    fireEvent.click(screen.getByTestId("memory-form-submit"));
    expect(screen.getByTestId("memory-title-error")).toHaveTextContent("Please give the memory a title.");
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("rejects a date in the future", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("memory-form-title"), { target: { value: "Moon landing" } });
    fireEvent.change(screen.getByTestId("memory-form-date"), { target: { value: "2030-01-01" } });
    fireEvent.click(screen.getByTestId("memory-form-submit"));
    expect(screen.getByTestId("memory-date-error")).toHaveTextContent("This date is in the future.");
  });

  it("offers places already used as suggestions", () => {
    const { container } = renderWithI18n(
      <MemoryForm mode="create" birthDate="2004-01-01" today="2026-11-30" suggestions={{ places: ["Penang"], people: [], tags: [] }} />,
    );
    expect(container.querySelector('datalist option[value="Penang"]')).not.toBeNull();
  });

  it("sends a valid memory to the save action", async () => {
    const onCreate = renderForm();
    fireEvent.change(screen.getByTestId("memory-form-title"), { target: { value: "First bike" } });
    fireEvent.change(screen.getByTestId("memory-form-date"), { target: { value: "2010-05-02" } });
    fireEvent.click(screen.getByTestId("memory-form-submit"));
    await waitFor(() => expect(onCreate).toHaveBeenCalledOnce());
    expect(onCreate.mock.calls[0]).toEqual([
      expect.objectContaining({ title: "First bike", date: "2010-05-02", datePrecision: "day" }),
    ]);
  });
});
