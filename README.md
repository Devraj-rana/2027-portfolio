# Devraj Rana — 2027 portfolio

[Visit devrajrana.dev](https://devrajrana.dev/) · [Projects](https://devrajrana.dev/work) · [Motion Lab](https://devrajrana.dev/lab) · [Contact](https://devrajrana.dev/contact)

A React, TypeScript and Three.js portfolio with seven case studies, ten interactive experiments, a 36-second project reel with an original instrumental score, and a contact page. The production build generates HTML for all 22 public routes plus a standalone 404 page.

## Exploring the homepage

Scroll, use the arrow keys, or drag on the sky to move between Intro, About, Work and Contact. The navigation and the progress line jump to specific scenes. Enter a project to see its full case study. Back returns you to that project group. The list icon opens page view and **3D view** returns to the particle experience.

The portfolio starts silent. The speaker enables the original score, which pauses while the reel is open. The motion button follows the system preference until the visitor chooses an override. WebGL2 draws the particles and orbiting DR mark. Browsers without it use Canvas 2D and the vector mark. Both modes follow the same scroll position.

- Edit the profile and project order in `src/content.ts` and the About copy in `src/SpatialHome.tsx`.
- Adjust wheel, drag and keyboard navigation in `src/scene/flight.ts`. Each About scene has its own shape. Work shows project pairs on wide screens and one project at a time in portrait.
- The GPU program lives in `src/scene/field.vert` and `src/scene/field.frag`. The renderer in `src/scene/universe.ts` scales its particle count with the viewport and stops when the tab is hidden.

## Preview on Windows

Double-click **Preview portfolio.cmd** in this folder. It serves the built site on the loopback interface and opens your default browser. The launcher uses Node.js 24 and needs no package installation when the supplied `dist` directory is present. Close its window to stop this copy of the server.

For the single-file edition, run `npm run offline` and open **preview/Devraj-Rana.html**. It carries the fonts, shaders, artwork, project images and soundtrack. External links and sending an email still need the corresponding apps or network connection. Internal navigation uses hash URLs in this edition.

## Project reel

Choose **Play reel** on the homepage. The audio loads on demand. Use M for sound, the transport controls to switch chapters and Escape to exit. The player pauses when the tab is hidden. If sound is unavailable, the visual timeline continues silently.

Project order in `src/content.ts` also controls the homepage selection and the reel chapters. The 36-second score in `public/audio/dr-reel.mp3` has one four-second opening, seven project shots and a closing title. When changing the number of shots, adjust the score, timeline and corresponding timing test together.

## Develop

Use Node.js 24 and npm. Open a terminal in this directory. On a fresh copy, install packages first.

```powershell
npm ci
npm run dev -- --port 5180
```

Open [the development site](http://127.0.0.1:5180/) in a browser. Editing a source file updates the development site.

| Command | Purpose |
| --- | --- |
| `npm run check` | Type-check all components and build settings |
| `npm run font` | Regenerate the custom Rana Display wordmark font from the supplied vector coordinates |
| `npm run verify` | Type-check, build pages, precompress, then run unit and local HTTP tests |
| `npm test` | Repeat the tests against the current build |
| `npm run preview` | Serve the current production build at [127.0.0.1:4180](http://127.0.0.1:4180/) |
| `npm run offline` | Refresh the self-contained HTML file in the preview directory |

Rebuild after editing for the launcher and standalone editions. The server indexes files when it starts, so restart it after a rebuild.

## Customize

- Edit `src/content.ts` to change the profile, social links, availability, live projects, descriptions, and experiment labels.
- Edit `src/scene/opening.ts` to change `LOADING_MS` (2,000) and `REVEAL_MS` (1,500). They share a clock, so a late animation frame cannot extend the intended duration. The intro runs on a new homepage visit or reload. It accepts **Skip** and **Escape** and respects the visitor’s motion preference.
- Edit `src/scene/renderer.ts`, `form.vert`, and `form.frag` for the WebGL artwork. The fourth shape projects a rotating Clifford torus from four dimensions. Each shape has a local fallback under `public/forms`.
- Edit `scripts/lettering.mjs` and `scripts/weights.mjs` to change the variable font used for Devraj’s name. Run `npm run font` afterwards. Rana Display is a purpose-built wordmark font. General text uses local Inter and IBM Plex Mono.
- The footer year is fixed at 2027 in `src/ui.tsx`. The opening label lives in `src/Intro.tsx` and the social preview is `public/share.jpg`.
- Replace the project previews under `public/work` with WebP images using the existing filenames. Default dimensions are 1503 × 680 on desktop and 384 × 863 on phones. For other dimensions set the project’s `sizes` values in `src/content.ts`.
- The navigation sequence in `src/PageTransition.tsx` takes 1.35 seconds. It uses a 500 ms cover, 210 ms hold and 640 ms reveal. The full motion preference also enables the 1.04 second Lab wipe.

## Where the motion appears

The homepage wordmark reacts to pointer distance, touch, scroll and clicks in `src/Signature.tsx`. Each row keeps a fixed width while the letters change weight. `src/PageTransition.tsx` handles navigation and history. The Lab uses an in-place transition so the expanded viewer stays open. Scroll timing and the section effects live in `src/scrollMotion.ts` and `src/styles/scenes.css`.

| Effect | Portfolio interaction |
| --- | --- |
| Glass shatter | The DR opening screen fractures to reveal the homepage |
| Silk page | Interactive cloth behind the About flipbook |
| Flashlight | Pointer-controlled illumination in Contact |
| Pour scroll | The floating back-to-top button fills as you scroll |
| Pond ripple | Move or tap the water in the homepage Motion Lab section |
| Photo trail | Sweep over the homepage biography |
| Sunset scroll | The sky and water change as the footer enters the viewport |
| Follow text | A moving ring of type follows the mouse over the sculpture |
| Book flip | Drag the corners or use the arrows in About |
| Liquid glass | Use the magnifier beside Interface in any case study |

The Lab includes full-size versions of all ten effects. Use the selector to change studies on a phone. The main sculpture supports drag, arrow keys and Enter. The footer motion switch stops automatic animation. The theme button changes the colour scheme with a radial wipe.

## Contact and saved work

Visitors can search, filter, switch between grid, list and carousel, and save project references. The saved-work drawer supports dragging, keyboard movement, swipe removal and undo. It stores only the chosen public project slugs on the visitor’s device. Theme and motion preferences also stay in the browser.

Contact opens a reviewable draft addressed to **contact@devrajrana.dev**. Visitors can include saved project links, open their email app, or copy the draft. They send the email themselves. No enquiries, passwords, tracking identifiers or private API keys are collected by the site. No mail server is configured.

## Deployment

The Cloudflare Worker `2027-portfolio` is linked to `main` in [Devraj-rana/2027-portfolio](https://github.com/Devraj-rana/2027-portfolio). Cloudflare runs `npm run build` and then `npx wrangler deploy` from the repository root. `wrangler.jsonc` serves the generated `dist` directory and returns the branded `404.html` for unknown routes. Static headers live in `public/_headers`. The reel soundtrack goes through `scripts/reel-worker.mjs` so browsers can seek by byte range. Matched pages and other assets still use the static service. See [Cloudflare’s range request guidance](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests).

For daily edits, run `npm run dev -- --port 5180` and preview the changes locally. Run `npm run verify` before publishing. Stage the intended changes, review `git diff --cached`, then commit and run `git push origin main` once. Cloudflare builds the pushed revision automatically. Local previews, secrets, build output and dependencies are excluded from Git.

## Search and sharing

The public origin defaults to `profile.site` in `src/content.ts`. Override it with `SITE_URL` for another production host. Titles, descriptions and short animation labels live in `src/routes.ts`. Both the HTML build and internal navigation use `src/metadata.ts` for canonical URLs, sharing cards and linked structured data. The About page describes Devraj Rana, and project pages point to their corresponding live products.

Each build regenerates `robots.txt`, `sitemap.xml` and a Markdown index at `llms.txt`. The index is an optional reading aid. It does not control ranking or crawler access. The branded 404 is excluded from the sitemap and marked `noindex`. To monitor branded searches, open Google Search Console for `devrajrana.dev` and filter the performance report by the exact query “Devraj Rana”.

The bundled local server supports Brotli and gzip negotiation, conditional requests, immutable caching for hashed assets, request timeouts and optional structured response logs. Set `DR_LOG=1` for local testing to print timings and the rolling p95 for the last 200 static responses. Public hosting controls its own delivery and monitoring.

See [ARTWORK.md](ARTWORK.md) for assets and attribution.
