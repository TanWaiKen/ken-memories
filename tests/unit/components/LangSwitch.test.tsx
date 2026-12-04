import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useI18n } from "@/components/ui/I18nProvider";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { renderWithI18n } from "../../componentHelpers";

function Labels() {
  const { t } = useI18n();
  return (
    <p data-testid="labels">
      {t("nav.story")} / {t("nav.timeline")}
    </p>
  );
}

describe("LangSwitch (FR7.1)", () => {
  it("changes every label to Chinese and back", () => {
    renderWithI18n(
      <>
        <LangSwitch />
        <Labels />
      </>,
    );
    expect(screen.getByTestId("labels")).toHaveTextContent("Story / Timeline");
    fireEvent.click(screen.getByTestId("lang-switch-zh"));
    expect(screen.getByTestId("labels")).toHaveTextContent("故事 / 时间线");
    fireEvent.click(screen.getByTestId("lang-switch-en"));
    expect(screen.getByTestId("labels")).toHaveTextContent("Story / Timeline");
  });

  it("remembers the choice in a cookie and marks the page language", () => {
    renderWithI18n(<LangSwitch />);
    fireEvent.click(screen.getByTestId("lang-switch-zh"));
    expect(document.cookie).toContain("klm_lang=zh");
    expect(document.documentElement.getAttribute("lang")).toBe("zh-CN");
    expect(screen.getByTestId("lang-switch-zh")).toHaveAttribute("aria-pressed", "true");
  });
});
