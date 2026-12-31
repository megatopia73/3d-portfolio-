# Rohit Sharma · Behind the Scan

A scroll-controlled portfolio built with React, TypeScript, Three.js, React Three Fiber and GSAP ScrollTrigger. The checkout and report use fictional records to illustrate a process. Work history is presented separately.

## Run locally

Use Node.js 22.12+ and npm. Run `npm ci` for a fresh checkout, then `npm run dev`. Open the loopback URL printed by Vite. Scroll through the film, jump to a chapter with the bottom navigation, or choose Work, About or Contact in the header.

## Edit

| File | What it controls |
| --- | --- |
| `src/profile.ts` | Jobs, technical skills and contact email |
| `src/App.tsx` | Hero, navigation, motion preferences and scroll controls |
| `src/Editorial.tsx` | Work illustrations, bio, education and contact |
| `src/story.ts` | Chapter names, captions and landing positions |
| `src/Stage.tsx` | Camera blending, adaptive resolution and render loop |
| `src/receipt.ts` | Paper mesh, printing, rollers and scanner light |
| `src/warehouse*.ts` | Indexed bars, racks, parcels, cutaway layers and report |
| `src/style.css`, `film.css`, `editorial.css`, `posters.css` | Typography, responsive layout and still frames |

The artwork, shaders, ink and geometry are generated locally. Fonts are bundled. The motion setting is saved in this browser and starts from the system preference. A missing WebGL 2 context or disabled motion switches to stills from the same scene.

## Build and check

- `npm run build` runs TypeScript checks and builds the static site in `dist/`.
- `npm run preview` serves the latest build locally.
- `npm test` builds, launches a temporary local preview and runs Playwright against an installed Google Chrome. It captures desktop and phone layouts in `test-results/`, checks navigation, reverse scrolling, keyboard actions, the email link, reduced motion and fallback behavior. Clipboard writes are intercepted so the test leaves the system clipboard alone. Frame timing samples measure animation callbacks in the test browser.
- `npm run stills` exports desktop and mobile WebP frames into `public/stills/` after visual changes. Leave the development server running at http://127.0.0.1:5173/ while exporting. Rebuild afterward.
