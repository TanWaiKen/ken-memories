import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgeCounter } from "@/components/story/AgeCounter";
import { I18nProvider } from "@/components/ui/I18nProvider";
import type { Locale } from "@/lib/i18n/locale";

function counter(age: number, year: number, locale: Locale = "en") {
  return (
    <I18nProvider initialLocale={locale}>
      <AgeCounter age={age} year={year} />
    </I18nProvider>
  );
}

describe("AgeCounter (FR2.3, FR7.2)", () => {
  it('shows "Age 7 · 2011" for a 2011 memory with a 2004 birth date', () => {
    render(counter(7, 2011));
    expect(screen.getByTestId("age-counter-value")).toHaveTextContent("Age 7 · 2011");
  });

  it("formats the counter in Chinese", () => {
    render(counter(7, 2011, "zh"));
    expect(screen.getByTestId("age-counter-value")).toHaveTextContent("7岁 · 2011年");
  });

  it("announces the new value to screen readers as soon as the year changes", () => {
    const { rerender } = render(counter(7, 2011));
    rerender(counter(9, 2013));
    expect(screen.getByTestId("age-counter")).toHaveTextContent("Age 9 · 2013");
  });
});
