import type { Metadata } from "next";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { todayIso } from "@/lib/domain/dates";
import { loadStoryData } from "@/lib/data";

export const metadata: Metadata = { title: "Story" };

type Search = { memory?: string | string[]; year?: string | string[]; explore?: string | string[]; step?: string | string[] };

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function toInt(value: string | undefined): number | undefined {
  if (!value || !/^\d{1,4}$/.test(value)) return undefined;
  return Number(value);
}

/** Story mode (FR2, FR8). Can start at a memory, a year (FR3.2), an explore space or a step. */
export default async function PlayPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [data, params] = await Promise.all([loadStoryData(), searchParams]);
  return (
    <StoryPlayer
      profile={data.profile}
      chapters={data.chapters}
      memories={data.memories}
      backgroundVersions={data.backgroundVersions}
      today={todayIso()}
      start={{
        memory: single(params.memory),
        year: toInt(single(params.year)),
        explore: single(params.explore),
        step: toInt(single(params.step)),
      }}
    />
  );
}
