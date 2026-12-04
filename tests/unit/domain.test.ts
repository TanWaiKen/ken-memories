import { describe, expect, it } from "vitest";
import { ageAt, ageForMemory } from "@/lib/domain/age";
import { groupByPerson, groupByPlace } from "@/lib/domain/browse";
import { chapterForDate, findOverlap } from "@/lib/domain/chapters";
import { lifeStage } from "@/lib/domain/character";
import { formatMemoryDate } from "@/lib/domain/dates";
import { foundCount, isAtExit, layoutFrames, nearestFrame } from "@/lib/domain/explore";
import {
  anchorMemory,
  buildStory,
  firstStepForYear,
  isEmptyStory,
  stepBack,
  stepForward,
  type StoryChapter,
} from "@/lib/domain/story";
import { chapterSegments, lifeProgress, timelineYears } from "@/lib/domain/timeline";
import { chapterSchema, memorySchema, parseWith, sniffImageType } from "@/lib/domain/validation";
import { storyMemory } from "../helpers";

function chapter(id: string, startYear: number, endYear: number, title = id): StoryChapter {
  return { id, title, startYear, endYear, color: "#123456", theme: "home", coverPhotoId: null, hasBackground: false };
}

const chapters = [chapter("early", 2004, 2010), chapter("primary", 2011, 2016), chapter("empty", 2017, 2021)];

describe("story sequence (FR2, FR8)", () => {
  const memories = [
    storyMemory("c", "2012-03-01"),
    storyMemory("a", "2005-06-01"),
    storyMemory("b", "2009-01-15"),
  ];
  const story = buildStory(memories, chapters);
  const kinds = story.steps.map((s) => (s.kind === "memory" ? `m:${s.memoryId}` : s.kind));

  it("presents memories in date order grouped by chapter (FR2.2)", () => {
    expect(kinds).toEqual(["chapter", "m:a", "m:b", "explore", "chapter", "m:c", "explore", "end"]);
  });

  it("clamps stepping back on the first step and forward on the last step (FR2.2)", () => {
    expect(stepBack(story, 0)).toBe(0);
    const last = story.steps.length - 1;
    expect(stepForward(story, last)).toBe(last);
    expect(story.steps[last].kind).toBe("end");
  });

  it("puts a chapter card before each chapter's first memory (FR2.4)", () => {
    expect(story.steps[0]).toEqual({ kind: "chapter", segment: 0 });
    expect(story.steps[4]).toEqual({ kind: "chapter", segment: 1 });
    expect(story.segments[1].chapter?.id).toBe("primary");
  });

  it("opens the explore space after each chapter's last memory and skips empty chapters (FR8.3)", () => {
    expect(story.steps[3]).toEqual({ kind: "explore", segment: 0 });
    expect(story.segments.map((s) => s.chapter?.id)).toEqual(["early", "primary"]);
  });

  it("follows an explore space with the next chapter's card (FR8.5)", () => {
    expect(story.steps[3].kind).toBe("explore");
    expect(story.steps[4].kind).toBe("chapter");
  });

  it("gives an empty story when there are no memories (FR2.6)", () => {
    expect(isEmptyStory(buildStory([], chapters))).toBe(true);
  });

  it("finds the first step for a year (FR3.2)", () => {
    expect(firstStepForYear(story, 2009)).toBe(2);
    expect(firstStepForYear(story, 2012)).toBe(5);
    expect(firstStepForYear(story, 2020)).toBeNull();
  });

  it("anchors the age counter to the nearest memory at or before a step", () => {
    expect(anchorMemory(story, 0)?.id).toBe("a");
    expect(anchorMemory(story, 4)?.id).toBe("b");
  });
});

describe("chapters (FR6.2)", () => {
  it("puts a memory no chapter covers into the Other memories group", () => {
    expect(chapterForDate(chapters, "2030-01-01")).toBeNull();
    const story = buildStory([storyMemory("x", "2003-02-02"), storyMemory("y", "2006-02-02")], chapters);
    expect(story.segments[0].chapter).toBeNull();
    expect(story.segments[1].chapter?.id).toBe("early");
  });

  it("detects overlapping year ranges but ignores the chapter being edited", () => {
    expect(findOverlap({ title: "x", startYear: 2010, endYear: 2012 }, chapters)?.id).toBe("early");
    expect(findOverlap({ id: "early", title: "x", startYear: 2004, endYear: 2009 }, chapters)).toBeNull();
  });
});

describe("dates and ages (FR5.3, FR6.1, FR7.2)", () => {
  it("formats day, month and year precision", () => {
    expect(formatMemoryDate("2002-06-12", "day", "en")).toBe("12 June 2002");
    expect(formatMemoryDate("2002-06-01", "month", "en")).toBe("June 2002");
    expect(formatMemoryDate("2002-01-01", "year", "en")).toBe("2002");
  });

  it("formats for the selected language", () => {
    expect(formatMemoryDate("2002-06-01", "month", "en")).toBe("June 2002");
    expect(formatMemoryDate("2002-06-01", "month", "zh")).toBe("2002年6月");
    expect(formatMemoryDate("2002-06-12", "day", "zh")).toBe("2002年6月12日");
  });

  it("computes age from the birth date with the birthday as the boundary", () => {
    expect(ageAt("2004-03-15", "2011-03-14")).toBe(6);
    expect(ageAt("2004-03-15", "2011-03-15")).toBe(7);
    expect(ageAt("2004-01-01", "2003-12-31")).toBe(0);
    expect(ageForMemory("2004-01-01", "2011-01-01", "year")).toBe(7);
  });
});

describe("character life stages (FR8.2)", () => {
  it("maps ages 3/9/15/20 to toddler/child/teen/adult", () => {
    expect([3, 9, 15, 20].map(lifeStage)).toEqual(["toddler", "child", "teen", "adult"]);
  });

  it("switches stage exactly at 6, 13 and 18", () => {
    expect([5, 6, 12, 13, 17, 18].map(lifeStage)).toEqual(["toddler", "child", "child", "teen", "teen", "adult"]);
  });
});

describe("explore space (FR8.4, FR8.6)", () => {
  const layout = layoutFrames(["m1", "m2", "m3"]);

  it("places one frame per memory, in order, left to right", () => {
    expect(layout.frames.map((f) => f.memoryId)).toEqual(["m1", "m2", "m3"]);
    expect(layout.frames[1].x).toBeGreaterThan(layout.frames[0].x);
    expect(layout.width).toBeGreaterThan(layout.frames[2].x);
  });

  it("finds the frame within reach of the character, or none", () => {
    expect(nearestFrame(layout.frames, layout.frames[1].x + 20)).toBe(1);
    expect(nearestFrame(layout.frames, layout.startX)).toBe(-1);
    expect(isAtExit(layout, layout.exitX)).toBe(true);
  });

  it("counts found frames from the visited set", () => {
    expect(foundCount(layout.frames, ["m2", "other"])).toEqual({ found: 1, total: 3 });
  });
});

describe("timeline and progress (FR2.5, FR3.1)", () => {
  it("lists every year from birth to now with memory counts", () => {
    const years = timelineYears(2004, 2026, ["2005-01-01", "2005-08-08", "2010-02-02"]);
    expect(years).toHaveLength(23);
    expect(years[0]).toEqual({ year: 2004, count: 0, age: 0 });
    expect(years[1]).toMatchObject({ year: 2005, count: 2 });
    expect(years[years.length - 1].year).toBe(2026);
  });

  it("computes the life progress fraction and chapter segments", () => {
    expect(lifeProgress("2004-01-01", "2004-01-01", "2024-01-01")).toBe(0);
    expect(lifeProgress("2004-01-01", "2014-01-01", "2024-01-01")).toBeCloseTo(0.5, 2);
    expect(lifeProgress("2004-01-01", "2030-01-01", "2024-01-01")).toBe(1);
    const segments = chapterSegments(chapters, 2004, 2023);
    expect(segments[0]).toMatchObject({ id: "early", from: 0 });
    expect(segments[0].to).toBeCloseTo(7 / 20);
    expect(segments[1].from).toBeCloseTo(segments[0].to);
  });
});

describe("browse by place and person (FR4.1, FR4.2)", () => {
  const items = [
    { id: "1", date: "2010-01-01", place: "Penang", people: ["Mum", "Dad"] },
    { id: "2", date: "2005-01-01", place: "Penang", people: ["Mum"] },
    { id: "3", date: "2008-01-01", place: null, people: [] },
  ];

  it("groups by place with counts and date order", () => {
    expect(groupByPlace(items)).toEqual([{ name: "Penang", count: 2, memories: [items[1], items[0]] }]);
  });

  it("groups by person with counts", () => {
    expect(groupByPerson(items).map((g) => [g.name, g.count])).toEqual([
      ["Dad", 1],
      ["Mum", 2],
    ]);
  });
});

describe("validation (FR6.6)", () => {
  const schema = memorySchema({ birthDate: "2004-01-01", today: "2026-11-30" });
  const valid = { title: "Bike", date: "2011-05-02", datePrecision: "day", story: "", place: null, people: [], tags: [] };

  it("accepts a valid memory and normalises month precision", () => {
    const result = parseWith(schema, { ...valid, date: "2011-05-20", datePrecision: "month" });
    expect(result).toMatchObject({ ok: true, value: { date: "2011-05-01" } });
  });

  it("rejects a missing title and a missing date", () => {
    const result = parseWith(schema, { ...valid, title: "  ", date: "" });
    expect(result).toEqual({ ok: false, errors: { title: "errors.titleRequired", date: "errors.dateRequired" } });
  });

  it("rejects a date in the future or before the birth date", () => {
    expect(parseWith(schema, { ...valid, date: "2027-01-01" })).toMatchObject({ errors: { date: "errors.dateInFuture" } });
    expect(parseWith(schema, { ...valid, date: "2003-12-31" })).toMatchObject({ errors: { date: "errors.dateBeforeBirth" } });
    // Year precision compares years, so the birth year itself is allowed.
    expect(parseWith(schema, { ...valid, date: "2004-01-01", datePrecision: "year" }).ok).toBe(true);
  });

  it("rejects a chapter whose end year is before its start year", () => {
    const result = parseWith(chapterSchema, { title: "X", startYear: 2010, endYear: 2009, color: "#112233", theme: "city" });
    expect(result).toEqual({ ok: false, errors: { endYear: "errors.endBeforeStart" } });
  });

  it("recognises real images and refuses other files", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffImageType(new TextEncoder().encode("RIFF1234WEBPVP8 "))).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
  });
});
