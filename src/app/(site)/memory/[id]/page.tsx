import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemoryView } from "@/components/memory/MemoryView";
import { idSchema } from "@/lib/domain/validation";
import { loadMemoryPage } from "@/lib/data";

export const metadata: Metadata = { title: "Memory" };

/** Where "Back" goes: the story scene, the explore space, or the place/person list the memory was opened from. */
function backHrefFor(from: string | undefined, memoryId: string): string {
  if (from?.startsWith("explore:")) return `/play?explore=${encodeURIComponent(from.slice("explore:".length))}`;
  if (from?.startsWith("place:")) return `/places?place=${encodeURIComponent(from.slice("place:".length))}`;
  if (from?.startsWith("person:")) return `/people?person=${encodeURIComponent(from.slice("person:".length))}`;
  return `/play?memory=${memoryId}`;
}

/** A memory's page with its gallery (FR5). */
export default async function MemoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const data = await loadMemoryPage(id);
  if (!data) notFound();
  const { memory } = data;
  return (
    <MemoryView
      memory={{
        id: memory.id,
        title: memory.title,
        date: memory.date,
        datePrecision: memory.datePrecision,
        story: memory.story,
        place: memory.place,
        people: memory.people,
        tags: memory.tags,
      }}
      photos={memory.photos.map((photo) => ({ id: photo.id, caption: photo.caption }))}
      birthDate={data.profile.birthDate}
      chapterTitle={data.chapterTitle}
      backHref={backHrefFor(typeof query.from === "string" ? query.from : undefined, memory.id)}
    />
  );
}
