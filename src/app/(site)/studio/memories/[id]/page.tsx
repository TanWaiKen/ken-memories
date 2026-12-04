import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MemoryForm } from "@/components/studio/MemoryForm";
import { PhotoManager } from "@/components/studio/PhotoManager";
import { PhotoUploader } from "@/components/studio/PhotoUploader";
import { todayIso } from "@/lib/domain/dates";
import { idSchema } from "@/lib/domain/validation";
import { loadMemoryEditor } from "@/lib/data";
import { getTranslator } from "@/lib/i18n/server";
import {
  deleteMemoryAction,
  deletePhotoAction,
  reorderPhotosAction,
  setCoverAction,
  updateCaptionAction,
  updateMemoryAction,
} from "../../actions";

export const metadata: Metadata = { title: "Edit memory" };

const photoActions = {
  updateCaption: updateCaptionAction,
  reorder: reorderPhotosAction,
  setCover: setCoverAction,
  remove: deletePhotoAction,
};

/** Edit a memory, add photos, and manage captions, order, cover and deletion (FR6.3–FR6.5). */
export default async function EditMemoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [data, { t }] = await Promise.all([loadMemoryEditor(id), getTranslator()]);
  if (!data?.memory) notFound();
  const { memory } = data;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/studio" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-soft">
          ← {t("nav.studio")}
        </Link>
        <Link href={`/memory/${memory.id}`} className="rounded-full px-4 py-2 text-sm font-bold text-teal hover:bg-teal/10">
          {t("story.openMemory")} →
        </Link>
      </div>
      <h1 className="font-display text-3xl font-black text-ink">{t("studio.editMemory")}</h1>
      <MemoryForm
        key={memory.updatedAt.toISOString()}
        mode="edit"
        memoryId={memory.id}
        initial={{
          title: memory.title,
          date: memory.date,
          datePrecision: memory.datePrecision,
          story: memory.story,
          place: memory.place,
          people: memory.people,
          tags: memory.tags,
        }}
        birthDate={data.profile.birthDate}
        today={todayIso()}
        suggestions={data.suggestions}
        onUpdate={updateMemoryAction}
        onDelete={deleteMemoryAction}
      />
      <PhotoUploader memoryId={memory.id} />
      <PhotoManager
        memoryId={memory.id}
        memoryTitle={memory.title}
        photos={memory.photos.map((photo) => ({ id: photo.id, caption: photo.caption }))}
        coverPhotoId={memory.coverPhotoId}
        actions={photoActions}
      />
    </div>
  );
}
