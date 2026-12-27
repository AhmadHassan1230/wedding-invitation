# Diya & Waleed — interactive e-invitation

Nikkah & Shendi (29 Jan 2027, Islamabad) and Walima (31 Jan 2027, Faisalabad).
Raw paintings (`art-src/`), earlier versions and design notes are kept locally and are not in this repository;
the finished artwork the site needs is in `public/art/`.

## Run

    npm run dev            # http://localhost:5173 (?open skips the gatefold)
    npm run build          # static site in dist/ — upload anywhere, at the root of a domain

## Three guest lists, one site

| Link | Guest sees |
|---|---|
| `/` | Both events |
| `/nikkah-shendi` | Nikkah & Shendi only |
| `/walima` | Walima only |

`src/version.ts` picks the version from the address; first-page wording is in `src/content.ts` (`intros`);
page titles and WhatsApp preview text and pictures are in `versions.json`. An edit to a shared part changes all three.
The site must sit at the root of its domain.

## Edit

- **All guest-facing text:** `src/content.ts` (names, hosts, dates, venues, programme, RSVP).
- **Artwork:** sources in `art-src/` (Antigravity) and `art-src/canva/` and `art-src/v4/`, `art-src/v6/`, `art-src/v8/`, `art-src/v9/` (generated in Canva).
  After changing any, run `node scripts/prepare-art.mjs`.
- **Closed card:** baked to `public/gate/` by `node scripts/bake-gate.mjs` (dev server running). Rerun after changing its border, paper or painting.
- **After any art change:** `node scripts/derive-art.mjs` makes the lighter @2x and old-iPhone copies.
- **Music:** `public/audio/song.m4a` (chorus three times, joined on the beat; rebuild with `scripts/make-song.sh`).
- **WhatsApp cards + link preview:** `node scripts/render-cards.mjs` → `whatsapp-invites/*.png|jpg`
  and `public/og.jpg`. They render the live components (`src/StaticCards.tsx`), so edits to
  `content.ts` flow into the cards.

## Before sharing the link

- Live at https://diya-waleed-wedding-invitation.vercel.app (Vercel deploys every push to `main`). The preview
  image address in `index.html` must be absolute; update it if the domain changes.
- The song is a commercial recording: check the licence before wider use.

## Map of the code

| File | What |
|---|---|
| `src/Gatefold.tsx` | 3D flaps, oval seal, open and close |
| `src/ornaments.tsx` | Die-cut card with printed borders |
| `src/Garlands.tsx` | Jasmine strings and swags, each moving on its own |
| `src/Illumination.tsx` | Painted gold borders bent round the card outline |
| `src/pieces.tsx` | Monogram, Bismillah, event text, postcard, RSVP |
| `src/App.tsx` | The page and its scroll choreography |
| `src/StaticCards.tsx` | WhatsApp cards and link preview |
| `scripts/shots.mjs` | Phone-size QA captures of the running dev server |
