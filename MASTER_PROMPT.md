# Rohit Sharma — Behind the Scan

Act as a creative director, motion designer and senior WebGL engineer. Build a complete, runnable, responsive 3D portfolio for Rohit Sharma, a Software Engineer and Full Stack .NET Developer based in Ghaziabad, India. Take this from art direction through implementation, browser testing and visual refinement. Work in the current project. Deliver the working site and source code.

## The creative idea

**What happens after the beep?** Turn a fraction of a second at a retail checkout into a scroll-controlled short film. A barcode becomes a physical warehouse. The warehouse becomes a data warehouse. One vermilion line connects every shot.

This is an illustrative demo inspired by Rohit’s work across retail, warehouse software and data engineering. Label it “Interactive demo” and use fictional sample data. Keep the three employers’ real contributions separate in the work section. Never imply they shared a system or that this scene recreates proprietary software.

## Direct the opening frame

Compose the first screen like a photographed industrial design poster. On a warm ivory background, set **ROHIT SHARMA** in huge, tightly spaced black type on the left. On the right, a sculptural strip of thermal receipt paper curls in an S around two brushed aluminium rollers. Crop one roller off the edge. The paper should feel close enough to touch. Give it a torn edge, faint fibres, crisp black ink, a soft underside shadow and a barcode that follows the curve. A thin red scanner beam spills onto the metal.

Show this copy immediately in real HTML.

> Rohit Sharma  
> Software Engineer · Full Stack .NET Developer  
> I build web applications, APIs and data systems for retail, warehouses and reporting.

Use “Follow the scan ↓” as the primary action. Keep Work, About and Contact accessible from the first frame. The paper advances one small step and stops under the beam. Let pointer movement shift reflections slightly. Skip loading gates and forced intros.

## Choreograph one continuous 3D sequence

Drive the following beats from local scroll progress within the demo. Every transition must look intentional going forward, backward or halfway through. Add short holds so each composition has time to register.

1. **Scan · 0–20%** — The camera moves close until the barcode fills the frame. As the beam travels across the paper, each ink bar casts a longer shadow, then lifts off the surface. The paper grain becomes the texture of a vast concrete floor. Hide the change in scale inside the macro shot.
2. **Stock · 20–50%** — Keep the spacing of the original bars as they grow into black steel warehouse racks. Crossbeams slide into place. Hundreds of small ivory cartons become visible. Drop the camera to shelf height and follow a single red parcel through an aisle. Lighting shifts from soft daylight to deep graphite with narrow overhead pools of light.
3. **Trace · 50–75%** — Track the red parcel from the side. A cutaway reveals three aligned layers for the checkout UI, API and inventory record. One pulse travels through them. A small type specimen beside the scene shows “Item scanned → Sale recorded → Stock 24 → 23”. Derive this state from scroll position so repeated scrubbing never subtracts twice.
4. **Report · 75–100%** — Crane straight overhead. Racks align into columns, cartons become cells and the red parcel becomes a highlighted sales record. The camera pulls back to reveal a report printed on the original receipt. The receipt feeds out of the rollers into the work section. Return to warm ivory and stillness.

Build the barcode, racks and report from a shared set of indexed positions. Use perspective, actual depth, occlusion, light and changing scale to sell the transformation. Avoid swapping between unrelated scenes with opacity fades. Make the precise instant when ink turns into architecture the most memorable shot on the site.

Use native vertical scrolling with a sticky stage. Provide “Skip to work” and a slim chapter selector with Scan, Stock, Trace and Report. Support taps, keyboard navigation and direct links. No forced scroll snapping, wheel interception or drag requirement. Make it easy for a recruiter to reach the work and contact details in seconds.

## Show the engineer behind the demo

Present work as three large editorial rows with dates, role, company and a visible first-person contribution. On focus, hover or tap, show a compact moving detail from the film beside the row. Use a shelf for Lenskart, sorted data columns for Indus Valley Partners and separated interface layers for Pristine. Keep all essential copy readable without interaction.

- **Lenskart.com via 4Bell Technology** — Software Engineer, Gurugram, March 2026–Present. “I work on point-of-sale and warehouse management applications, contributing to backend services and database functionality with .NET, SQL Server and PostgreSQL.”
- **Indus Valley Partners** — Engineer, Noida, October 2025–March 2026. “I built ETL processes and reports for data warehouse operations, using SQL to prepare data for reporting.”
- **Pristine Business Solutions Pvt. Ltd.** — Full Stack Web Developer, Noida, April 2023–October 2025. “I developed and maintained web applications with Angular, TypeScript and ASP.NET Core, backed by SQL Server.”

In About, show 3+ years of experience and a short first-person bio. Group skills by how they fit into a request. Use a clean typographic diagram with Interface (Angular, TypeScript, JavaScript, HTML, CSS), Services (C#, ASP.NET Core, Web API, microservices) and Data (SQL Server, PostgreSQL, SQL, ETL). Include a compact education line for a bachelor’s degree in Computer Science and Engineering, Hi-Tech Institute of Engineering and Technology, 2023, and a diploma in Information Technology, Board of Technical Education, Lucknow, 2020.

Close with **“Let’s work together.”** The last strip of paper tears neatly along a perforation to reveal **rs21946@gmail.com**. Make the address visible at rest with a working mailto link and Copy email button. Show “Ghaziabad, India · Open to relocation”. Keep the phone number private. Only include a résumé download if a public-safe copy is supplied. Omit unsupported social links, invented projects, performance statistics, testimonials and skill percentages.

## Visual and motion rules

- Limit the palette to paper ivory #F3F0E8, ink #141414, brushed silver and signal red #FF4025. Reserve red for the active event. Use dark text for readability.
- Pair Archivo Black or a similar heavy grotesk with IBM Plex Mono for timestamps and labels. Use generous margins, oversized chapter numbers, fine rules and asymmetric crops. Avoid generic dashboard cards, neon gradients, floating tech logos, code rain and decorative particle fields.
- Give every material a distinct movement. Paper flexes and settles. Steel locks into alignment. Light travels instantly. Let the camera ease smoothly with a stable horizon. Keep text crisp and steady while the 3D world moves.
- On phones, stack the title above the object, reframe the camera for portrait compositions and shorten the travel between scenes. Preserve the barcode transformation and keep controls thumb-friendly. Avoid horizontal overflow.

## Engineering and delivery

Respect the existing stack if suitable. For an empty project use React, TypeScript, Vite, Three.js with React Three Fiber, and GSAP ScrollTrigger. Use one persistent WebGL canvas, a single source of animation progress and semantic HTML for all copy. Use a subdivided ribbon mesh for the paper, a generated ink texture, procedural metal rollers, instanced cartons and a custom shader for the moving scan light. Create the required geometry and assets locally. Do not leave placeholder models or depend on remote 3D embeds.

Aim for 60 fps on capable desktops and stable motion on mobile. Measure before claiming results. Load the text and a matching poster immediately, then bring in WebGL. Cap pixel density, adapt detail to observed frame times, reuse geometry, avoid per-frame React state updates and pause rendering when hidden. Reduce shadows and material costs before sacrificing the main transformation.

Respect reduced-motion preferences and include a motion toggle. For reduced motion or unavailable WebGL, present four beautifully composed still illustrations with the same story and functional links. Preserve text contrast, visible keyboard focus and native page scrolling.

Run the production build. Inspect the first screen, every chapter and the transitions between them at desktop and mobile widths. Test fast scrolling, reverse scrolling, resizing, keyboard access, reduced motion, WebGL failure and contact actions. Fix clipping, camera jumps, broken links, blank frames and console errors. Finish with run instructions, a short list of editable content files, and an honest summary of what you tested. Do not publish the site externally.

**Final creative test** — Freeze the animation halfway between the barcode and the warehouse. In that single frame, a viewer should be able to see both the ink on a receipt and a building large enough to walk through.
