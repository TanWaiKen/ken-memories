# Requirements — Ken's Life Memories

## Intent analysis

Ken (born 2004) wants a private, interactive website that tells his life story from birth to today, built around his own photos. A visitor "plays through" his life like a simulator: a character walks from scene to scene through time, each life stage opens as a chapter with photos, a short story, places and people, and after each chapter there is a space the character can explore to discover that chapter's memories. Ken is the only editor and, for this first version, the only viewer.

**Goals**

- G1. Relive the whole life story in order, from birth (2004) to today, as a playable journey: a character moves scene to scene, and every chapter ends in a space to explore.
- G2. Find any memory quickly: by year, by place, or by person.
- G3. Adding a memory with photos is quick and simple, from a phone or a computer.
- G4. Family photos stay private: never in the public git repo, never reachable without signing in.
- G5. Costs nothing to run (free tiers).

**Decisions from the questions** (`requirements-analysis-questions.md`)

| Question | Decision |
|---|---|
| Who can view | Only Ken, behind a sign-in. Sharing with family is a later step. [Q1] |
| Language | English and Chinese interface with a switch. Stories are written in any language. [Q2] |
| Experience | Story mode with a playable character: the character walks from scene to scene, and after each chapter there is an explorable space; plus the animated age/year counter, chapter transitions and a timeline to jump to any year. [Q3] [Q5] |
| Hosting | Vercel free plan, private Vercel Blob photo storage, free hosted Postgres database. [Q4] |
| Birth year | 2004. The story starts in 2004 and ages are counted from it. [Q6] |

## Key decisions made by the assistant

Ken delegated all design and technical choices. Each decision lists the alternatives considered.

| ID | Decision | Why | Alternatives rejected |
|---|---|---|---|
| D1 | **Next.js (App Router) + TypeScript + Tailwind CSS**, one app containing both the viewer and the editor ("Studio") | First-class on Vercel, server-side sign-in checks on every page, one codebase | Astro static site (no built-in editor or private pages); separate React SPA + API (two things to deploy) |
| D2 | **Single owner password** stored as a bcrypt hash in an environment variable; signed, HTTP-only session cookie (30 days) | Only one user, so no sign-up, email or third-party login is needed; nothing to configure but one secret | Auth.js with Google login (needs OAuth app setup); Clerk (extra service and account) |
| D3 | **Photos in a private Vercel Blob store**; the site streams each photo through a signed-in route, so no photo has a public URL | Meets the privacy goal (G4) on the chosen host | Public Blob URLs (guessable/shareable links); photos in git (rejected by Ken's constraint) |
| D4 | **Postgres (Neon, via Vercel Marketplace) with Drizzle ORM**; on Ken's computer the same schema runs in an embedded Postgres (PGlite) with no install | Same SQL locally and online; free tier is enough | A JSON file in Blob storage (risk of stale overwrites); SQLite file (does not persist on Vercel) |
| D5 | **Photos are resized in the browser before upload** (display copy max 2048 px, thumbnail max 480 px, JPEG/WebP) and the photo's date is read from its camera data to pre-fill the memory date | Phone photos are often over Vercel's 4.5 MB upload limit; smaller files make the site fast | Upload originals and resize on the server (hits the upload limit and costs compute) |
| D6 | **Chapters are year ranges Ken defines** (e.g. "Childhood 1995–2006"); each memory falls into the chapter that contains its date | Ken names his own life stages; no fixed age bands | Fixed age bands (do not fit everyone's life); picking a chapter by hand for every memory (more work) |
| D7 | **Motion library for animations**, with all animation turned off when the device asks for reduced motion | Smooth cinematic transitions with accessibility built in | Hand-written CSS animations only (harder to choreograph chapter transitions) |
| D8 | **Built-in English/Chinese dictionary** with a cookie-remembered switch | Two languages and a few dozen labels do not need an i18n framework | next-intl with locale URLs (more routing complexity than needed) |
| D9 | **Side-scrolling 2D scenes built from SVG and HTML** (the character walks left/right; the page draws layered, parallax backgrounds), driven by a small game loop of our own | Light and fast on phones, works with keyboard, touch and screen readers, and fits inside the Next.js app with no extra engine | Phaser game engine (heavy download, canvas-only so photos and text are less accessible); 3D with Three.js (slow on older phones, much more art needed) |
| D10 | **Original artwork drawn in code**: an SVG character whose look (hair, skin, outfit colours) Ken picks in the Studio, and a themed scene per chapter (sky colour, ground, silhouettes such as houses, a school, a campus, a city). Ken can also upload his own background picture per chapter, for example one he made with an image generator | Works with no outside art service or account; every chapter still looks different; Ken can make it more personal later | Depending on an AI image service from the site itself (needs an API key and costs money per image); licensed sprite packs (licences and a mismatched style) |
| D11 | **Suggested starting chapters** created on first run from the 2004 birth year, all editable or deletable: Early years 2004–2010, Primary school 2011–2016, Secondary school 2017–2021, College & university 2022–2025, Working life 2026–today | The story is playable from day one, and Ken only renames or adjusts | Starting with no chapters (empty world until Ken sets them up) |

## Functional requirements

### FR1. Owner sign-in

- **FR1.1** The system shall show a sign-in page and grant a session only when the entered password matches the configured owner password hash.
  - Given the correct password, when Ken signs in, then he lands on the Story page and stays signed in for 30 days unless he signs out.
  - Given a wrong password, when he submits, then an error message is shown and no session is created.
- **FR1.2** The system shall require a valid session for every page, every photo, and every editor action; without one, pages redirect to sign-in and photo/API requests return HTTP 401.
- **FR1.3** The system shall block sign-in for 15 minutes after 5 failed attempts from the same network address within 15 minutes.
- **FR1.4** The system shall let Ken sign out, which ends the session immediately.

### FR2. Story mode (the life simulator)

- **FR2.1** The system shall open on a title screen showing Ken's name, birth date and a "Start from birth" button; a "Continue" button resumes at the last memory viewed (remembered in the browser).
- **FR2.2** The system shall present memories in date order, grouped by chapter, and let the viewer step forward and back one memory at a time with on-screen buttons, the left/right arrow keys, and swipe gestures on touch screens.
  - Given the first memory, when the viewer steps back, then nothing breaks and they stay on the first memory (the Back button is disabled).
  - Given the last memory, when the viewer steps forward, then an "end of the story so far" screen is shown.
- **FR2.3** The system shall show an age-and-year counter (for example "Age 7 · 2002") that animates to the new value whenever the viewer moves to a memory in a different year.
- **FR2.4** The system shall show a full-screen chapter title card (chapter name, year range, cover photo) when the viewer enters a new chapter, moving forward or back.
- **FR2.5** The system shall show a progress bar of the whole life (birth to today) with chapter segments, marking the current position.
- **FR2.6** When no memories exist yet, the system shall show a friendly empty state with a link to the Studio instead of an error.

### FR8. Playable character and explorable spaces

- **FR8.1** The system shall show a character in Story mode who walks from one scene to the next whenever the viewer moves forward or back (walking animation from one side of the scene to the other), with each memory shown as its own scene.
  - Given the viewer presses the right arrow (or the Forward button, or swipes left), when the next memory is in the same chapter, then the character walks into the next scene and that memory's photo and title appear.
- **FR8.2** The character shall visibly grow up along the story: a baby/toddler look for ages 0–5, a child for 6–12, a teenager for 13–17 and an adult from 18, based on the age at the memory being shown.
- **FR8.3** After the last memory of each chapter, the system shall open that chapter's **explore space**: a wider side-scrolling scene, themed for the chapter, where the viewer moves the character freely left and right (arrow keys or A/D, on-screen left/right buttons, or tapping a spot to walk there).
- **FR8.4** Every memory of the chapter shall appear in its explore space as a framed photo (its cover photo) placed along the scene; when the character stands at a frame, its title shows and pressing Enter/Space or tapping the frame opens the memory page.
  - Given a chapter with 12 memories, when its explore space opens, then 12 frames are placed along the scene in date order and each opens the right memory.
  - Given a chapter with no memories, when its explore space would open, then it is skipped and the story continues to the next chapter.
- **FR8.5** Each explore space shall have an exit at its right end ("Continue to the next chapter") that moves on to the next chapter's title card, and a way to leave to the Timeline at any time.
- **FR8.6** The system shall remember which memories in each explore space have been opened and mark them as visited (for example a small tick on the frame), and show "found 5 of 12" for the space.
- **FR8.7** In the Studio, Ken shall be able to pick the character's look (hair style, hair colour, skin tone, outfit colour) and, for each chapter, a scene theme (from at least 5 built-in themes) and an optional uploaded background picture.

### FR3. Timeline

- **FR3.1** The system shall show a timeline of every year from Ken's birth year to the current year, with each year marked by how many memories it holds; years with no memories are shown but dimmed.
- **FR3.2** Selecting a year with memories shall open Story mode at that year's first memory.

### FR4. Browse by place and by person

- **FR4.1** The system shall list every place used by any memory, with its memory count, and show the matching memories in date order when one is selected.
- **FR4.2** The system shall list every person named in any memory, with their memory count, and show the matching memories in date order when one is selected.

### FR5. Memory page

- **FR5.1** The system shall show a memory's title, date, Ken's age at that date, chapter, place, people, tags and story, and a photo gallery.
- **FR5.2** The gallery shall open any photo full-screen with captions, next/previous navigation (buttons, arrow keys, swipe) and close on Escape.
- **FR5.3** Dates may be exact (day), month-only or year-only; the page shall show the date at the precision it was entered (for example "June 2002" or "2002").

### FR6. Studio (Ken's editor)

- **FR6.1** The system shall let Ken set his display name and birth date (pre-set to the year 2004); ages throughout the site are computed from the birth date.
- **FR6.2** The system shall let Ken create, rename, re-date, recolour and delete chapters (title, start year, end year, optional cover photo). Chapters may not overlap; a memory not covered by any chapter is shown in an automatic "Other memories" group.
- **FR6.3** The system shall let Ken create, edit and delete memories with: title (required, max 120 characters), date (required) with precision, story (optional, max 10,000 characters), place (optional), people (optional list), tags (optional list).
- **FR6.4** The system shall let Ken add several photos to a memory at once (JPEG, PNG, WebP or HEIC-converted-by-browser images), resizing them in the browser per D5, and pre-fill the memory date from the first photo's camera date when the date is still empty.
- **FR6.5** The system shall let Ken set a caption on each photo, reorder photos, choose the cover photo, and delete photos; deleting a photo or memory also deletes its stored image files.
- **FR6.6** The system shall reject invalid input with a clear message next to the field: missing title or date, a date before the birth date or in the future, a chapter whose end year is before its start year, or a file that is not an image.
- **FR6.7** Place and people fields shall suggest values already used, so the same place or person is spelled the same way.

### FR7. Language switch

- **FR7.1** The system shall offer an English/中文 switch on every page that changes all interface labels, and remember the choice in the browser.
- **FR7.2** Dates and ages shall be formatted for the selected language (for example "June 2002" / "2002年6月").

## Non-functional requirements

- **NFR1 Privacy.** No photo file is ever committed to git (the local photo folder is git-ignored and a test confirms it); no photo is reachable without a session (a request with no session returns 401); photos are stored in a private store with no public URL.
- **NFR2 Responsive.** Every page works without horizontal scrolling at viewport widths from 360 px to 1920 px.
- **NFR3 Performance.** Display images are at most 2048 px on the longest side and thumbnails at most 480 px; lists and galleries load thumbnails, not display images; photos are served with a private cache of at least 1 day.
- **NFR4 Accessibility.** Every photo has alt text (its caption, else the memory title); everything in Story mode and the gallery can be done with the keyboard; when the device asks for reduced motion, transitions are replaced by instant changes.
- **NFR5 Cost.** The site runs within the free tiers of Vercel (Hobby), Vercel Blob and Neon Postgres for a personal archive of up to roughly 2,000 photos.
- **NFR6 Easy local run.** On Ken's computer, `npm install` and `npm run dev` start the full site with only the owner password configured: no database server or cloud account needed.
- **NFR7 Secrets.** The owner password hash, session secret, database URL and Blob token come only from environment variables; none are committed to git.
- **NFR8 Reliability of data.** Every editor change is saved in the database transactionally; a failed photo upload leaves no half-saved memory and shows Ken a retry message.
- **NFR9 Smooth play.** Character movement and scene transitions run at 60 frames per second on a mid-range phone (no long tasks over 50 ms while walking), and the game loop pauses when the browser tab is hidden.

## Constraints

- Hosting is Vercel (Hobby/free plan) with Vercel Blob (private) and a Postgres database from the Vercel Marketplace. [Q4]
- Photos and personal data must never be stored in the public GitHub repository `TanWaiKen/ken-memories`. [desc]
- Ken is the only editor and the only viewer in this version. [Q1]
- Interface in English and Chinese. [Q2]

## Assumptions

- A1. Ken's photo library for the site is up to about 2,000 photos; larger archives may need a paid storage tier. [assumption]
- A2. Ken has (or will create) a free Vercel account and connects it to his GitHub when the site goes live; deployment pauses for him at that point. [assumption]
- A3. iPhone HEIC photos are converted to JPEG by the browser or phone when picked for upload (iOS does this automatically); other browsers may need Ken to export as JPEG. [assumption]
- A4. Life chapters do not overlap in time. [assumption]
- A5. Ken mentioned Gemini in Antigravity for help. The site itself does not call any AI service (D10); Ken can make background pictures or character art with Gemini or any other tool and upload them through the Studio. [assumption]
- A6. Ken's exact birth day is not known yet; the site uses 1 January 2004 until Ken sets the real date in the Studio, so ages may be off by up to a year until then. [assumption]

## Out of scope (this version)

- Family viewers, shared password or per-person accounts (planned next; the sign-in design leaves room for it). [Q1]
- Videos and audio/music.
- A map view of places, "on this day" reminders, AI-written stories.
- Comments, likes, or editing by anyone other than Ken.
- Enemies, scores, puzzles or other game rules: the character explores and discovers, nothing more. [Q5]
- Calling an AI image service (such as Gemini) from the site. [assumption]

## Open questions

- None blocking. Sharing with family will be its own piece of work when Ken wants it.

## Sources

- `[desc]` Initial description: the project request recorded in `project-description.json`.
- `[Q1]`–`[Q6]` Answers in `requirements-analysis-questions.md` (Q5 and Q6 come from Ken's change request at the first approval).
- `[assumption]` Assistant assumptions listed above, to be confirmed by Ken at this approval.
