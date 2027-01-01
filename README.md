# Rohit Sharma · Behind the Scan

A scroll-controlled portfolio built with React, TypeScript, Three.js, React Three Fiber and GSAP ScrollTrigger. The checkout and report use fictional records to illustrate a process. Work history is presented separately.

## Run locally

Use Node.js 22.12+ and npm. Run `npm ci` for a fresh checkout, then `npm run dev`. Open the loopback URL printed by Vite. Scroll through the film, jump to a chapter with the bottom navigation, or choose Work, About or Contact in the header.

## Opening shot

The first visit to the top of the page starts a 3.1-second shot. The camera pulls back from the engraved roller as the receipt feeds through and the scanner lights up. Move the mouse to orbit the receipt, or move it outside the window to recenter. Scrolling takes control immediately. Choose **Skip intro** to finish the shot or **Replay intro** to run it again. Deep links and reduced motion bypass the opening.

## Interact with the models

Drag a model to rotate it. With the model focused, use the left and right arrows to turn it, Home to reset the angle and Enter to run its action. On touch screens, horizontal swipes rotate the model and vertical swipes scroll the page.

- In Work, scroll or select an employer. Dispatch the parcel, sort the data columns or open the application layers. Each action can be reversed.
- In About, select Interface, Services or Data to bring the corresponding board forward. Next layer cycles through the three boards.
- In Contact, tap the printer to tear off the current ticket and print another one. Save contact downloads a vCard with Rohit’s name and email. It does not send a message or access the address book.

## Edit

| File | What it controls |
| --- | --- |
| `src/profile.ts` | Jobs, technical skills and contact email |
| `src/App.tsx` | Hero, navigation, motion preferences and scroll controls |
| `src/Editorial.tsx` | Job controls, bio, education, email actions and vCard |
| `src/story.ts` | Chapter names, captions and landing positions |
| `src/Stage.tsx` | Camera blending, adaptive resolution and render loop |
| `src/opening.ts` | Opening camera path, replay, scroll handoff and mouse response |
| `src/spindle.ts` | Machined end caps, engraved scales and metal reflections |
| `src/receipt.ts` | Paper mesh, printing, rollers and scanner light |
| `src/warehouse*.ts` | Indexed bars, racks, parcels, cutaway layers and report |
| `src/gallery.ts`, `src/studio.ts` | Scroll measurements, model lighting, camera poses and transitions |
| `src/journey.ts`, `src/journey.css` | Camera path, lens, framing, scroll distances and text timing between scenes |
| `src/transfer.ts`, `src/transfer-paper.ts` | Scanner gates, circuit track, paper and rollers along the camera path |
| `src/work-*.ts` | Work mechanisms, controls for each assembly and chassis |
| `src/about-model.ts`, `src/about-ink.ts` | Circuit boards, illuminated connections and labels |
| `src/contact-model.ts` | Printer mechanism, paper, perforation and ink |
| `src/style.css`, `film.css`, `editorial.css`, `posters.css` | Typography, responsive layout and still frames |

The artwork, shaders, ink and geometry are generated locally. Fonts are bundled. The motion setting is saved in this browser and starts from the system preference. A missing WebGL 2 context or disabled motion switches to stills from the same scene.

## Build and check

- `npm run build` runs TypeScript checks and builds the static site in `dist/`.
- `npm run preview` serves the latest build locally.
- `npm test` builds, launches a temporary local preview and runs Playwright against an installed Google Chrome. It captures desktop and phone layouts in `test-results/` and checks navigation, reverse scrolling, dragging, keyboard controls, model actions, the vCard, the email link, reduced motion and WebGL fallback. Clipboard writes are intercepted to leave the system clipboard alone. Frame timing samples measure browser animation callbacks during two six-second scrolls.
- With the dev server at http://127.0.0.1:5173/, run `npm run layout` for responsive screenshots, overflow checks, direct links and touch emulation.
- Run `npm run hero` against the dev server to capture the opening, inspect mouse movement at all four corners and check responsive layouts. Add `-- --export` to regenerate the opening and settled hero stills from the live camera.
- Run `npm run journey` against that same dev server to capture the camera moves in both directions and check motion changes during a crossing.
- After changing a model, use `npm run exhibits` to export transparent WebP images for every action state. Use `npm run stills` to update the film images. Both commands read the running dev server and save to `public/stills/`. Rebuild afterward.
