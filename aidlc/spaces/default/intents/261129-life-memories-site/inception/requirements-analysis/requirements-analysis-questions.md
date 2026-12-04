# Requirements Analysis — Questions

Project: Ken's Life Memories — an interactive website that tells Ken's life story from birth to today through photos.

Everything else (tech stack, page design, data model, editor screens) will be decided by the assistant, as requested. These four questions cover the things only you can decide: who sees your photos, what language the site speaks, how "game-like" it feels, and where it lives.

## Q1. [Product owner] Who can view the site?

Your photos are private family photos, so the site needs some kind of lock. This decides how family and friends get in.

A. One shared family password — anyone with the password can view; you have a separate editor login (Recommended: simplest for relatives, nothing to sign up for)
B. Individual accounts — each family member gets their own login that you create
C. Mostly public — the site is open, but you can mark some memories as private (password needed)
D. Only me — nobody else can view for now
X. Other (please specify)

[Answer]: D — Only me

## Q2. [Product owner] What language should the site be in?

This sets the language of menus, buttons and labels. You can still write each story in any language you like.

A. English
B. Chinese (中文)
C. English and Chinese, with a switch (Recommended if your family reads both)
D. Malay (Bahasa Melayu)
X. Other (please specify)

[Answer]: C — English and Chinese, with a switch

## Q3. [Designer] How "game-like" should the life simulator feel?

This decides the main experience when someone opens the site.

A. Story mode — start at birth and step forward through life: a big animated year/age counter, each life stage opens like a chapter with a cinematic transition, plus a timeline bar to jump to any year (Recommended: feels like a simulator, still easy for older relatives)
B. Game mode — a little character walks along a "life road" map; reaching each stop opens that memory
C. Simple — a clean timeline and photo gallery, no animations
X. Other (please specify)

[Answer]: A — Story mode

## Q4. [Operations] Where should the site run, and what can it cost?

The site needs somewhere to live online and somewhere private to keep your photos (never in the public GitHub repo).

A. Vercel free plan + private Vercel photo storage + a free hosted database — about USD 0/month for a personal site; you sign in to Vercel with GitHub when it's time to go live (Recommended: easiest to set up and update)
B. AWS (S3 for photos, Amplify or CloudFront for the site) — about USD 1–5/month; needs an AWS account
C. Only on my own computer for now — no hosting, put it online later
X. Other (please specify)

[Answer]: A — Vercel free plan + private Vercel photo storage + free hosted database

## Q5. [Designer] Should a character move through the story? (follow-up from Ken's change request at the approval gate)

Ken asked at the first review: "I born 2004 and I really want like their is a character that can be move from scene to scene maybe after each chapter there is a space for them to explore". This refines the Story mode answer to Q3.

A. Story mode only, no character (the earlier answer to Q3)
B. Story mode with a playable character: the character walks from scene to scene through the story, and after each chapter there is an explorable space where the character walks around and finds that chapter's memories
C. Full game mode only: the character and a life-road map replace Story mode
X. Other (please specify)

[Answer]: B — Story mode with a playable character that moves scene to scene, plus an explorable space after each chapter (Ken's own words at the approval gate)

## Q6. [Product owner] What year was Ken born? (follow-up from Ken's change request)

Needed to start the story at birth and to compute ages.

A. 2004
X. Other (please specify)

[Answer]: A — 2004 ("I born 2004")
