import { TitleScreen } from "@/components/story/TitleScreen";
import { buildStory } from "@/lib/domain/story";
import { loadStoryData } from "@/lib/data";

/** Title screen (FR2.1) or the empty state when there are no memories yet (FR2.6). */
export default async function HomePage() {
  const data = await loadStoryData();
  const story = buildStory(data.memories, data.chapters);
  return (
    <TitleScreen
      displayName={data.profile.displayName}
      birthDate={data.profile.birthDate}
      look={data.profile.look}
      memoryCount={data.memories.length}
      chapterCount={story.segments.length}
    />
  );
}
