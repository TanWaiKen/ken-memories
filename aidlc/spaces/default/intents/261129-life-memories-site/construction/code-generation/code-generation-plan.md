# Code Generation Plan — Ken's Life Memories

## Summary

- Builds: the whole site — owner sign-in, playable Story mode with a growing character and an explore space per chapter, Timeline, Places, People, Memory pages, the Studio editor with photo upload, English/中文 switch
- Touches: new Next.js app at the project root (`package.json`, `src/`, `drizzle/`, `tests/`, config files) and three ignore lines added to the existing `.gitignore`
- Tests: about 50 Vitest unit tests, one per requirement plus a happy-path test per component, all under `tests/unit/`
- Adds: 1 data-model element no requirement asks for by name, `login_attempts`; see Assumptions

## Inputs

- Requirements: `aidlc/spaces/default/intents/261129-life-memories-site/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR9, decisions D1–D11).
- Express scope: no Units, no design stages. This plan is the design.

## Technology (from decisions D1–D11)

- Next.js (latest stable, App Router) + React + TypeScript (strict), Tailwind CSS v4, the `motion` animation library.
- Drizzle ORM. Online: Neon Postgres through `@neondatabase/serverless` when `DATABASE_URL` is set. Locally: embedded Postgres with `@electric-sql/pglite`, stored in `.data/pglite/` (git-ignored), when `DATABASE_URL` is not set.
- Photos: `@vercel/blob` with private access when `BLOB_READ_WRITE_TOKEN` is set; otherwise files under `.data/uploads/` (git-ignored).
- Sign-in: `bcryptjs` to check the password against `OWNER_PASSWORD_HASH`; `jose` to sign a JWT session cookie with `SESSION_SECRET`.
- Validation: `zod`. Photo date reading in the browser: `exifr`.
- Tests: Vitest (+ `@testing-library/react` and `jsdom` for component tests).
- Before writing Next.js code, read the version-matched docs in `node_modules/next/dist/docs/` (for example, the request interceptor file may be `proxy.ts` rather than `middleware.ts` in the installed version).

## Project layout

```
src/
  app/
    login/                      sign-in page + action (FR1.1, FR1.3)
    (site)/                     everything behind the sign-in check
      page.tsx                  title screen (FR2.1)
      play/                     Story mode + explore spaces (FR2, FR8)
      timeline/                 (FR3)
      places/ people/           (FR4)
      memory/[id]/              memory page + gallery (FR5)
      studio/                   editor: profile, look, chapters, memories, photos (FR6, FR8.7)
    api/photos/[id]/[variant]/  signed-in photo streaming (FR1.2, NFR1, NFR3)
    api/upload/                 photo upload endpoint (FR6.4)
  proxy.ts (or middleware.ts)   redirect / 401 without a session (FR1.2)
  lib/
    db/        schema.ts, client.ts, migrate.ts, seed.ts
    repo/      profile.ts, chapters.ts, memories.ts, photos.ts, loginAttempts.ts
    storage/   index.ts (interface), local.ts, blob.ts
    auth/      password.ts, session.ts, rateLimit.ts
    domain/    age.ts, dates.ts, chapters.ts, story.ts, character.ts, explore.ts, browse.ts, timeline.ts, validation.ts
    i18n/      dictionaries.ts (en, zh), format.ts, locale.ts
  components/
    story/     StoryPlayer, Scene, Character, AgeCounter, ChapterCard, LifeProgress, ExploreSpace, PhotoFrame, useGameLoop, useControls
    gallery/   Lightbox
    studio/    ProfileForm, LookPicker, ChapterForm, MemoryForm, PhotoUploader, PhotoManager
    ui/        LangSwitch, Nav, EmptyState
drizzle/       generated SQL migrations
tests/unit/    one file per area (see unit-test-instructions.md)
scripts/       hash-password.mjs (prints a bcrypt hash for OWNER_PASSWORD_HASH)
```

## Steps

### Step 1: Project structure and production configuration skeleton — FR1–FR8 (foundation)
- [x] Create `package.json` (scripts: `dev`, `build`, `start`, `lint`, `test`, `db:generate`, `hash-password`), `tsconfig.json` (strict, `@/*` → `src/*`), `next.config.ts`, `postcss.config.mjs`, `src/app/globals.css` (Tailwind v4), `eslint.config.mjs`.
- [x] Install the packages listed under Technology with npm.
- [x] Append to the existing `.gitignore` (it is Ken's file; the work cannot meet NFR1/NFR7 without this): `node_modules/`, `.next/`, `.data/`, `.env*` with `!.env.example`, `next-env.d.ts`, `coverage/`.
- [x] Create `.env.example` listing `OWNER_PASSWORD_HASH`, `SESSION_SECRET`, `DATABASE_URL` (optional), `BLOB_READ_WRITE_TOKEN` (optional), with comments. No real values (NFR7).

### Step 2: Test runner bootstrap
- [x] Create `vitest.config.ts` (node environment by default, `jsdom` for `tests/unit/components/**`, `@/` alias, setup file `tests/setup.ts`).
- [x] Record the exact command in `unit-test-instructions.md`: `npx vitest run tests/unit` and confirm it runs (zero tests is acceptable at this point).

### Step 3: Data model — implement (FR6.1–FR6.5, FR8.6, FR8.7, NFR8)
- [x] `src/lib/db/schema.ts` with Drizzle tables:
  - `profile` (single row): `id`, `display_name`, `birth_date` (date, default 2004-01-01 per A6), `character_look` (jsonb: hairStyle, hairColor, skinTone, outfitColor) — FR6.1, FR8.7, `updated_at`.
  - `chapters`: `id` (uuid), `title`, `start_year`, `end_year`, `color`, `theme` (enum: home, school, campus, city, nature), `background_photo_key` (nullable), `cover_photo_id` (nullable), `created_at`, `updated_at` — FR6.2, FR8.7.
  - `memories`: `id` (uuid), `title` (≤120), `date` (date), `date_precision` (enum: day, month, year), `story` (text ≤10,000), `place` (nullable), `people` (text[]), `tags` (text[]), `cover_photo_id` (nullable), `created_at`, `updated_at` — FR6.3, FR5.3.
  - `photos`: `id` (uuid), `memory_id` (fk, cascade), `display_key`, `thumb_key`, `width`, `height`, `caption`, `sort_order`, `taken_at` (nullable), `created_at` — FR6.4, FR6.5.
  - `login_attempts`: `id`, `ip`, `attempted_at`, index on (`ip`, `attempted_at`) — FR1.3 (see Assumptions).
- [x] `src/lib/db/client.ts`: Neon driver when `DATABASE_URL` is set, else PGlite at `.data/pglite` (NFR6); one shared instance.
- [x] Generate SQL migrations into `drizzle/` with drizzle-kit; `src/lib/db/migrate.ts` applies them on first use for both drivers.
- [x] `src/lib/db/seed.ts`: on an empty database insert the profile ("Ken", 2004-01-01) and the five starting chapters from D11 — Early years 2004–2010 (home), Primary school 2011–2016 (school), Secondary school 2017–2021 (school), College & university 2022–2025 (campus), Working life 2026–current year (city).

### Step 4: Data model — tests
- [x] `tests/unit/db.test.ts`: migrations apply on a fresh in-memory PGlite; seed creates 1 profile + 5 non-overlapping chapters and is idempotent (running twice adds nothing); deleting a memory cascades its photo rows.

### Step 5: Repository / data access — implement (FR4, FR6, NFR8)
- [x] `src/lib/repo/*.ts`: typed functions for profile get/update, chapters CRUD (refuses overlaps), memories CRUD with filters (by year, place, person), photos add/update caption/reorder/set cover/delete, distinct places and people with counts, login-attempt record/count. Multi-row writes run in a transaction (NFR8). Deleting a photo or memory returns the storage keys to delete.
- [x] `src/lib/storage/`: `put(key, bytes, contentType)`, `get(key)` (stream + content type), `del(keys[])`; `local.ts` writes under `.data/uploads/` and rejects keys containing `..`; `blob.ts` uses `@vercel/blob` with `access: 'private'`. Errors are thrown with a clear message, never swallowed.

### Step 6: Repository / data access — tests
- [x] `tests/unit/repo.test.ts` (in-memory PGlite): create/edit/delete memory; overlapping chapter refused; places/people counts; photo reorder and cover; transaction rolls back when one insert fails.
- [x] `tests/unit/storage.test.ts`: local put/get/del round trip in a temp folder inside the project; `..` key rejected.

### Step 7: Business logic — implement (FR2–FR8)
- [x] `domain/age.ts`: age at a date from the birth date (FR6.1, FR2.3).
- [x] `domain/dates.ts`: format by precision and locale ("June 2002" / "2002年6月" / "2002") (FR5.3, FR7.2).
- [x] `domain/chapters.ts`: chapter for a date; "Other memories" group for uncovered dates; overlap check (FR6.2).
- [x] `domain/story.ts`: build the ordered story sequence: title → for each chapter [chapter card → memory scenes… → explore space (skipped when the chapter has no memories)] → end screen; step forward/back clamped at both ends; find the first step for a year (FR2.2, FR2.4, FR2.6, FR3.2, FR8.3–FR8.5).
- [x] `domain/character.ts`: life stage from age (0–5 toddler, 6–12 child, 13–17 teen, 18+ adult) (FR8.2).
- [x] `domain/explore.ts`: place one frame per memory in date order along the explore space width; nearest frame within reach of the character position; "found X of Y" from a visited-set (FR8.4, FR8.6).
- [x] `domain/timeline.ts`: every year from birth year to the current year with memory counts (FR3.1); life progress fraction and chapter segments (FR2.5).
- [x] `domain/browse.ts`: group memories by place / person, sorted by date (FR4).
- [x] `domain/validation.ts`: zod schemas: title required ≤120, date required, not before birth date, not in the future; story ≤10,000; chapter end ≥ start; image types only (FR6.6).
- [x] `auth/password.ts` (bcrypt compare), `auth/session.ts` (sign/verify JWT, 30-day expiry, HTTP-only, SameSite=Lax, Secure in production), `auth/rateLimit.ts` (5 failures in 15 minutes → blocked for 15 minutes) (FR1.1, FR1.3, FR1.4).
- [x] `i18n/`: English and Chinese dictionaries with the same keys; locale cookie read/write (FR7.1).

### Step 8: Business logic — tests
- [x] `tests/unit/domain.test.ts`, `tests/unit/auth.test.ts`, `tests/unit/i18n.test.ts`: one test per requirement listed in `unit-test-instructions.md`, plus the edge cases named there (first/last step clamping, empty chapter skipped, birthday boundary for age, future date rejected, sixth failed sign-in blocked, dictionaries have identical keys).

### Step 9: API / endpoints — implement (FR1, FR6, NFR1, NFR3)
- [x] Request interceptor (`proxy.ts` or `middleware.ts`, per installed Next.js docs): no valid session → pages redirect to `/login`, `/api/*` returns 401 (FR1.2). Sessions are verified again inside every server action and route handler, not only in the interceptor.
- [x] `/login` server action: rate limit check → password check → set cookie → redirect to `/`; sign-out action clears the cookie (FR1.1, FR1.3, FR1.4).
- [x] `GET /api/photos/[id]/[variant]` (`display` | `thumb`): session check, stream from storage, `Cache-Control: private, max-age=86400` (NFR1, NFR3). Unknown id → 404.
- [x] `POST /api/upload`: session check; multipart with the resized display + thumb blobs, size cap 4 MB per file, image content types only; writes storage first, then the photo row; on a database failure deletes the stored files and returns an error the UI can retry (NFR8, FR6.4, FR6.6).
- [x] Studio server actions: profile, character look, chapters, memories, photo caption/order/cover/delete (deletes storage files too) (FR6, FR8.7).

### Step 10: API / endpoints — tests
- [x] `tests/unit/api.test.ts`: photo route returns 401 with no session and 200 + private cache header with one; upload rejects a non-image and an oversize file; upload cleans up stored files when the database insert fails; login action blocks after 5 failures.

### Step 11: Frontend behaviour — implement (FR2–FR8, NFR2, NFR4, NFR9)
- [x] Layout with nav (Story, Timeline, Places, People, Studio), language switch and sign-out; responsive 360–1920 px (NFR2, FR7.1).
- [x] Title screen: name, birth date, "Start from birth", "Continue" from localStorage (FR2.1); empty state linking to the Studio (FR2.6).
- [x] `StoryPlayer`: side-scrolling scenes, one per memory; `Character` SVG (original drawing, life-stage variants, walk cycle, look from profile) walks to the next scene on forward/back; `AgeCounter` animates "Age 7 · 2011"; `ChapterCard` full-screen title card; `LifeProgress` bar with chapter segments; controls: buttons, ←/→, swipe (FR2.2–FR2.5, FR8.1, FR8.2).
- [x] `ExploreSpace`: wide themed `Scene` with parallax layers (5 themes: home, school, campus, city, nature; optional uploaded background), `PhotoFrame` per memory, free movement (←/→, A/D, on-screen buttons, tap-to-walk), Enter/Space/tap opens the nearby memory, visited ticks and "found X of Y" in localStorage, exit to next chapter and to Timeline (FR8.3–FR8.6).
- [x] `useGameLoop`: requestAnimationFrame loop, pauses when the tab is hidden, no per-frame React re-render of the whole scene (transform on a ref) (NFR9).
- [x] Reduced motion: all transitions become instant and the character teleports instead of walking (NFR4).
- [x] Timeline, Places, People pages (FR3, FR4); Memory page with `Lightbox` (←/→, swipe, Escape, captions, alt text) (FR5, NFR4).
- [x] Studio: `ProfileForm`, `LookPicker` with live character preview, `ChapterForm` (title, years, colour, theme, background upload), `MemoryForm` with place/people suggestions (FR6.7) and field-level errors (FR6.6), `PhotoUploader` (multi-select, canvas resize to 2048/480 px WebP or JPEG, EXIF date pre-fill, per-file progress and retry) (FR6.4, D5), `PhotoManager` (caption, drag/arrow reorder, cover, delete) (FR6.5).
- [x] Add `data-testid` attributes to interactive elements.

### Step 12: Frontend behaviour — tests
- [x] `tests/unit/components/*.test.tsx` (jsdom): Character renders the right life stage for an age; AgeCounter shows the formatted value; StoryPlayer moves forward/back with arrow keys and clamps at the ends; ExploreSpace opens the nearby frame on Enter and shows "found 1 of N"; Lightbox closes on Escape; LangSwitch changes labels; MemoryForm shows the title-required error; PhotoUploader's resize helper limits the long side to 2048/480 px (canvas mocked).

### Step 13: Environment / build configuration
- [x] `scripts/hash-password.mjs`: prompts for a password and prints the bcrypt hash and a random `SESSION_SECRET`.
- [x] Confirm `npm run build` and `npm run lint` pass with no environment except `OWNER_PASSWORD_HASH` and `SESSION_SECRET`.
- [x] `tests/unit/privacy.test.ts`: `git check-ignore` confirms `.data/uploads/x.jpg` and `.env.local` are ignored (NFR1, NFR7).

### Step 14: Documentation and traceability
- [x] Write `code-summary.md` in the record (how to set the password, run locally, environment variables, deploy notes); leave Ken's `README.md` unchanged.
- [x] Produce `traceability.json` mapping every FR/NFR ID to its implementation or test file.

## Assumptions

- `login_attempts` table (added in Step 3): FR1.3 needs failed sign-ins remembered across serverless instances, and a database table is the only shared store in this design. Rows older than 1 day are deleted on each sign-in attempt.
- `character_look` column on `profile` and `theme` / `background_photo_key` on `chapters` are asked for by FR8.7; `taken_at` on `photos` is asked for by FR6.4's camera-date pre-fill.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:feae9d085aef5a6a689ae09b6eb667008e9265d95c521ecd8210945ff5035031",
  "contract_sha256": "sha256:fe2496254319e21e91034e358a23ba8dee4d3b8b14ac7c6abdf0fec2a8be41ef"
}
```
