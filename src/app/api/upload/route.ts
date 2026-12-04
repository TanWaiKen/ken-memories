import { createUploadHandler } from "@/lib/api/uploadRoute";
import { getDb } from "@/lib/db/client";
import { getSessionSecret } from "@/lib/env";
import { getStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";

export const POST = createUploadHandler({ getDb, getStorage, getSessionSecret });
