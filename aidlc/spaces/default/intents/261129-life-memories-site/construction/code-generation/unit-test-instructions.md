# Unit Test Instructions — Ken's Life Memories

## Framework and configuration

- Runner: Vitest, configured in `vitest.config.ts` at the project root.
- Environments: `node` for `tests/unit/*.test.ts`; `jsdom` for `tests/unit/components/*.test.tsx` (with `@testing-library/react` and `@testing-library/jest-dom`, set up in `tests/setup.ts`).
- Path alias `@/` → `src/`.

## How to run this work's tests

This is a single, zero-Unit build, so the whole unit-test folder is this work's scope:

```bash
npx vitest run tests/unit
```

Run one area while working, for example:

```bash
npx vitest run tests/unit/domain.test.ts
```

No environment variables, database server or cloud account are needed: database tests use an in-memory PGlite instance, storage tests use a temporary folder inside the project, and auth tests generate their own test password hash and session secret.

## Expected coverage

Minimal test strategy: one test per requirement plus a happy-path test per component, about 50 tests. There is no line-coverage floor for the express scope; Build and Test runs the full suite.

| Requirement | Test file | What it checks |
|---|---|---|
| FR1.1 | auth.test.ts | correct password verifies; wrong password does not |
| FR1.2 | api.test.ts | photo route 401 without session |
| FR1.3 | auth.test.ts, api.test.ts | 6th failure within 15 min is blocked; allowed again after 15 min |
| FR1.4 | auth.test.ts | sign-out produces an expired cookie |
| FR2.1 | components/TitleScreen.test.tsx | "Continue" appears only with a saved position |
| FR2.2 | domain.test.ts, components/StoryPlayer.test.tsx | date order; back on first step and forward on last step clamp |
| FR2.3 | components/AgeCounter.test.tsx | shows "Age 7 · 2011" for a 2011 memory with a 2004 birth date |
| FR2.4 | domain.test.ts | a chapter card precedes each chapter's first memory |
| FR2.5 | domain.test.ts | life progress fraction and chapter segments |
| FR2.6 | domain.test.ts | empty memory list gives the empty state |
| FR3.1 | domain.test.ts | every year 2004..current year, counts correct |
| FR3.2 | domain.test.ts | first step for a year |
| FR4.1 / FR4.2 | domain.test.ts, repo.test.ts | grouping and counts by place and person |
| FR5.1 | components/MemoryView.test.tsx | title, age, place, people shown |
| FR5.2 | components/Lightbox.test.tsx | arrows move, Escape closes |
| FR5.3 | domain.test.ts | day / month / year precision formatting |
| FR6.1 | domain.test.ts | age from birth date, birthday boundary |
| FR6.2 | repo.test.ts, domain.test.ts | overlap refused; uncovered date → "Other memories" |
| FR6.3 | repo.test.ts | create, edit, delete memory |
| FR6.4 | components/PhotoUploader.test.ts | resize helper caps 2048 / 480 px |
| FR6.5 | repo.test.ts | reorder, cover, delete returns storage keys |
| FR6.6 | domain.test.ts, api.test.ts | missing title, future date, end<start, non-image refused |
| FR6.7 | repo.test.ts | distinct places/people for suggestions |
| FR7.1 | i18n.test.ts, components/LangSwitch.test.tsx | same keys in en and zh; switch changes labels |
| FR7.2 | domain.test.ts | "June 2002" vs "2002年6月" |
| FR8.1 | components/StoryPlayer.test.tsx | forward key moves to the next memory scene |
| FR8.2 | domain.test.ts, components/Character.test.tsx | ages 3/9/15/20 → toddler/child/teen/adult |
| FR8.3 | domain.test.ts | explore step follows each chapter's last memory; empty chapter skipped |
| FR8.4 | domain.test.ts, components/ExploreSpace.test.tsx | one frame per memory in date order; Enter opens the nearby one |
| FR8.5 | domain.test.ts | explore step is followed by the next chapter card |
| FR8.6 | domain.test.ts | "found X of Y" from the visited set |
| FR8.7 | repo.test.ts | character look and chapter theme saved and read back |
| NFR1 | privacy.test.ts, api.test.ts | uploads folder git-ignored; no-session photo request 401 |
| NFR3 | api.test.ts | `Cache-Control: private, max-age=86400` |
| NFR4 | components/Character.test.tsx | reduced motion → no walk animation |
| NFR6 | db.test.ts | migrations + seed run on PGlite with no env |
| NFR7 | privacy.test.ts | `.env.local` git-ignored |
| NFR8 | repo.test.ts, api.test.ts | transaction rollback; upload cleans stored files on DB failure |
| NFR2, NFR5, NFR9 | — | checked in Build and Test (responsive layout, free-tier fit, frame budget); not unit-testable |

## Mocking and stubbing

- Database: a fresh in-memory PGlite per test file with migrations applied; no mocks of SQL.
- Storage: the local driver pointed at a temporary folder under the project (`.data/test-uploads-<random>`), removed after the run.
- Vercel Blob: never called in unit tests; the blob driver is covered by its interface only.
- Browser APIs: canvas and `createImageBitmap` mocked for the resize helper; `matchMedia` mocked for reduced motion; localStorage from jsdom.
- Session secret and password hash: generated inside the test.

## Test data

- Profile: birth date 2004-01-01 unless a test sets another.
- Memories created by small factory helpers in `tests/helpers.ts` (title, date, precision, place, people).
