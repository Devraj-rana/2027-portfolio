# Portfolio artwork

The 1200 × 630 share image in `public/devraj-rana.jpg` is a screenshot of the 3D homepage. The WebGL scene uses points sampled from the local font and the DR vector. The background music reuses the original portfolio reel score.

## Original visual assets

The hero uses original procedural parametric surfaces, 4D projection and GLSL lighting. The WebP versions in `public/forms/0.webp` through `public/forms/3.webp` are rendered fallbacks. The DR monogram, Rana Display outlines, intro light trails, radial fracture, sunsets and liquid waves are generated from the project’s own code.

The built-in ImageGen tool created four still images for the interactive studies. These are the prompt descriptions for the artwork. All four use a wide, full-bleed editorial composition without captions, visible branding or watermarks. The `-sm.webp` variants serve the photo trails.

| File | Art direction |
| --- | --- |
| `public/lab/passage.webp` | A cool slate-blue volcanic coast in Iceland at blue hour. A freestanding mirrored rectangular portal reflects a golden peach sunset, clouds and seawater. |
| `public/lab/signal.webp` | Luxury brushed silver over-ear headphones suspended over seamless vermilion orange, with mesh cushions and a tiny orange switch. Crisp product lighting. |
| `public/lab/relay.webp` | A young adult male sprinter facing right in a neon chartreuse technical jacket and wraparound sunglasses. Street sports editorial photography with 35 mm panning blur and a pale grey background. |
| `public/lab/still.webp` | A minimal cantilevered travertine gallery on a Mediterranean slope with a circular opening, olive tree, steps, sharp afternoon shadows and pale blue sky. |

## Project reel

The reel draws a parametric ribbon with Canvas and animates each device, title and transition from the audio playhead. The original 36-second instrumental was generated with OpenAI Sound for this portfolio. The published MP3 is a stereo encode of the full recording.

## Project previews

Desktop and mobile captures in `public/work` show the seven projects supplied by Devraj Rana. The live URLs and names are in `src/content.ts`. Hisaab links to the public site at [hisaabb.lovable.app](https://hisaabb.lovable.app/) because the preview URL requested a login. The Delicios deployment displays the product name Bhookha. Project imagery and branding belong to their respective owners.

## Fonts and code

Rana Display covers the letters and punctuation in the homepage name. The source coordinates are included in `scripts/lettering.mjs`. Inter and IBM Plex Mono use the SIL Open Font License. The production build includes their notices and the React, React DOM, Three.js, Lucide and Lenis licenses in `dist/licenses`.
