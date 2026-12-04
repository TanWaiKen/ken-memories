import { describe, expect, it } from "vitest";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatAgeYear, interpolate, translate, translateMessage } from "@/lib/i18n/format";
import { localeCookieString, parseLocale } from "@/lib/i18n/locale";

describe("dictionaries (FR7.1)", () => {
  it("have exactly the same keys in English and Chinese", () => {
    expect(Object.keys(dictionaries.zh).sort()).toEqual(Object.keys(dictionaries.en).sort());
  });

  it("have no empty labels", () => {
    for (const dictionary of Object.values(dictionaries)) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value.trim(), key).not.toBe("");
      }
    }
  });

  it("change the labels with the language", () => {
    expect(translate("en", "nav.story")).toBe("Story");
    expect(translate("zh", "nav.story")).toBe("故事");
  });
});

describe("formatting (FR2.3, FR7.2)", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(interpolate("found {found} of {total}", { found: 1, total: 3 })).toBe("found 1 of 3");
    expect(interpolate("{a} {b}", { a: "x" })).toBe("x {b}");
  });

  it("formats the age-and-year counter in both languages", () => {
    expect(formatAgeYear(7, 2011, "en")).toBe("Age 7 · 2011");
    expect(formatAgeYear(7, 2011, "zh")).toBe("7岁 · 2011年");
  });

  it("falls back to a generic message for an unknown key", () => {
    expect(translateMessage("en", "errors.titleRequired")).toBe("Please give the memory a title.");
    expect(translateMessage("en", "no.such.key")).toBe(translate("en", "errors.generic"));
  });
});

describe("locale cookie (FR7.1)", () => {
  it("parses only supported languages and defaults to English", () => {
    expect(parseLocale("zh")).toBe("zh");
    expect(parseLocale("fr")).toBe("en");
    expect(parseLocale(undefined)).toBe("en");
  });

  it("remembers the choice for a year", () => {
    expect(localeCookieString("zh")).toContain("klm_lang=zh");
    expect(localeCookieString("zh")).toContain("Max-Age=31536000");
  });
});
