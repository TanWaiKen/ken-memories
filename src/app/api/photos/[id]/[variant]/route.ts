import { createPhotoHandler } from "@/lib/api/photoRoute";
import { getDb } from "@/lib/db/client";
import { getSessionSecret } from "@/lib/env";
import { getStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";

export const GET = createPhotoHandler({ getDb, getStorage, getSessionSecret });
