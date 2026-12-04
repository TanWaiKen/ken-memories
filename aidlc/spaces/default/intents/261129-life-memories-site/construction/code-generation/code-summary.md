# Code Summary — Ken's Life Memories

## What was built

A private Next.js 16 site that plays Ken's life from birth (2004) to today as a side-scrolling story with a character who grows up, an explorable space after every chapter, plus Timeline, Places, People, a Memory page and a Studio editor, in English and 中文.

| Area | Where |
|---|---|
| Config | `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `drizzle.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore` (lines appended) |
| Database | `src/lib/db/` (schema, client, migrate, seed), `drizzle/0000_magenta_northstar.sql` |
| Data access and photo storage | `src/lib/repo/`, `src/lib/storage/` (local folder or private Vercel Blob) |
| Business logic | `src/lib/domain/` (age, dates, chapters, story, character, explore, timeline, browse, validation, themes) |
| Sign-in | `src/lib/auth/`, `src/proxy.ts`, `src/app/login/` |
| Language | `src/lib/i18n/`, `src/components/ui/LangSwitch.tsx` |
| API routes | `src/app/api/photos/[id]/[variant]`, `src/app/api/upload`, `src/app/api/chapters/[id]/background` |
| Pages | `src/app/(site)/`: title, play, timeline, places, people, memory/[id], studio |
| Story and game | `src/components/story/` (StoryPlayer, Scene, sceneArt with 5 themes, Character, ExploreSpace, PhotoFrame, ChapterCard, AgeCounter, LifeProgress, useGameLoop, useControls, progressStore) |
| Studio | `src/components/studio/` (ProfileForm, LookPicker, ChapterForm, MemoryForm, PhotoUploader, PhotoManager, imageResize) |
| Password tool | `scripts/hash-password.mjs` |

## Decisions made while building

- Versions: next 16.4.6, react 19.3.1, drizzle-orm 0.45.4, @electric-sql/pglite 0.6.1, @neondatabase/serverless 1.2.2, @vercel/blob 2.9.0, motion 14.14.0, vitest 5.1.2, tailwindcss 4.3.5, zod 4.6.7, jose 6.2.18, bcryptjs 3.0.3. TypeScript stays at 6.0.3 and ESLint at 9.39.5, because the Next.js lint tooling does not support the newer majors yet.
- `src/proxy.ts` is the request guard (Next 16 renamed `middleware` to `proxy`). Every page loader, server action and route handler checks the session again.
- Neon uses its WebSocket pool driver, because the HTTP driver has no transactions (NFR8).
- Uploads are checked by file signature, not just declared type; 4 MB per file; stored files are deleted if the database write fails.
- Smooth play (NFR9): the game loop moves scene layers through refs, so React does not re-render every frame; the loop pauses when the tab is hidden.
- "Continue" position and explore ticks are kept in the browser (localStorage).

## Differences from the plan

- The title screen is its own page (`/`), not the first step of the story; the story starts at the first chapter card.
- Chapters with no memories get no card and no explore space, so the seeded future chapters stay hidden until they have memories.
- Walking back into the previous chapter flashes its card for about 1.4 s as an overlay, not as a separate step.
- One extra route, `GET /api/chapters/[id]/background`, serves a chapter's private background picture (FR8.7).
- `.gitignore` also ignores `*.tsbuildinfo`; `package.json` has `"type": "module"`.

## Tests

- `npx vitest run tests/unit`: 18 files, 113 tests, all passing (re-run at review time).
- `npm run lint` and `npm run build` passed.
- Local server check: `/login` 200; `/` without sign-in redirects to `/login`; photo API without sign-in 401; all seven signed-in pages 200 with the 5 seeded chapters.

## Not yet checked (for Build and Test)

- Nobody has looked at the story, explore spaces and Studio in a browser yet: layout at 360–1920 px (NFR2), 60 fps while walking (NFR9), reduced motion, Lightbox swipe.
- Real photo upload from a phone, including EXIF date pre-fill and retry.
- Free-tier fit (NFR5) needs one production deploy.
- `npm audit` reports 8 issues in other packages' dependencies (dev-only esbuild in drizzle-kit, and an old zod inside @vercel/blob). The automatic fix would downgrade packages, so it was not applied.
- Two cold server instances starting at once could both try the first migration; the seed itself is safe.

## Run it locally

```powershell
npm install
npm run hash-password
```

Put the two printed lines into a new `.env.local` file, then:

```powershell
npm run dev
```

The local database (`.data/pglite`) and photos (`.data/uploads`) are created automatically and are git-ignored.

## Environment variables

| Name | Needed | Notes |
|---|---|---|
| `OWNER_PASSWORD_HASH` | always | bcrypt hash from `npm run hash-password` (in `.env.local` the `$` signs are escaped; on Vercel use the raw value) |
| `SESSION_SECRET` | always | random string from the same script |
| `DATABASE_URL` | production | Neon, added by the Vercel Neon integration |
| `BLOB_READ_WRITE_TOKEN` | production | from a **private** Vercel Blob store |
