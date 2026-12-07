---
name: saas-ui-motion-video
description: End-to-end SaaS UI Motion & Product Video playbook for Remotion (Linear/Stripe/Vercel craft). Covers beat-sheet storyboarding, adaptive 16:9 (Hero/Launch) + 9:16 (Reels/TikTok) multi-format layouts from one codebase, 5 core SaaS motion primitives (3D Camera Stage, Virtual Cursor, Live UI Simulation, Kinetic Typography, SFX Sync), and mandatory keyframe visual QA via `remotion still` + `read_file` before MP4 render. Activate for office-animator and office-ui-designer on SaaS demo videos, launch trailers, or feature reels.
---

# Skill: SaaS UI Motion Video (`saas-ui-motion-video`)

Turn a SaaS product, feature, or landing page into a studio-grade **UI motion video** (Linear / Stripe / Vercel / Apple aesthetic) — shipping both **`16:9` (Web Hero / Launch)** and **`9:16` (Reels / TikTok / Shorts)** cleanly from **one shared Remotion codebase**.

> Pair this playbook with `remotion-best-practices` (Remotion API/render details) and `animate` (easing/spring craft). Load `ckm:brand` or `copywriting` when brand tokens or launch hooks need sharpening.

---

## Stage 1: Brand Lock & Beat Sheet (CEO Storyboard Gate)

**Never jump straight into writing 500 lines of JSX.** Produce a crisp Beat Sheet first and pause for CEO approval (or confirm the brief if already detailed):

1. **Lock Brand Tokens (`src/video/tokens.ts`):** Background surface (deep dark `#090B10` or crisp light `#F8FAFC`), 1 primary accent, 1 semantic success color, display + UI font pair, border radius, and shadow style matching the real product.
2. **Design the Beat Sheet (Default 30s @ 30fps = 900 frames):**

| Scene | Time / Frames (30fps) | Purpose | Visual & Camera Direction | On-Screen Copy (Max 6–8 Words) | SFX Cue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Hook** | `0–3s` (`0–90`) | Stop the scroll | Bold kinetic headline or crisp pain-point UI glitch → clean wipe | *"Invoices shouldn't take 3 hours."* | Soft riser + pop |
| **2. UI Reveal** | `3–8s` (`90–240`) | Establish product | Product window enters with `perspective(1200px)` tilt-to-flat settle | *"Meet Acme Billing."* | Deep whoosh |
| **3. Hero Action** | `8–16s` (`240–480`) | Show real interaction | Camera zooms `1.45x` onto input/button; Virtual Cursor clicks / `Cmd+K` types | *"One command. Done."* | Crisp click + key taps |
| **4. Proof / Wow** | `16–24s` (`480–720`) | Payoff & velocity | Camera pans to result card: KPI counter rolls up + toast notification slides in | *"Paid in 12 seconds."* | Subtle chime |
| **5. CTA** | `24–30s` (`720–900`) | Brand recall | UI pulls back smoothly; logo lockup + URL / CTA pill holds 2.5s | *"Try free at acme.app"* | Warm resolve hit |

- **Timing Discipline:** Show the product UI by **second 4 at the latest**. Cut any scene that just reads a paragraph of text.

---

## Stage 2: Adaptive `16:9` + `9:16` Architecture (Single Codebase)

Register both formats in `src/Root.tsx` sharing the exact same typed `props` (Zod schema) and scene components:

| Composition ID | Resolution | FPS | Safe Zone Padding | UI Framing Strategy |
| :--- | :---: | :---: | :--- | :--- |
| `SaasLaunch16x9` | `1920 × 1080` | `30` | `64px` all sides | Full desktop app frame (sidebar + canvas) with cinematic pan/zoom. |
| `SaasReel9x16` | `1080 × 1920` | `30` | Top `220px`, Bottom `380px`, Sides `64px` *(avoids TikTok/Reels HUD)* | **Do NOT shrink a tiny 16:9 desktop screen into a 9:16 letterbox.** Stack: Bold Kinetic Copy (top third) + zoomed/cropped Hero UI Card or mobile-adapted component (center) + dynamic captions (above bottom safe zone). |

- Expose a tiny helper `useVideoFormat()` reading `useVideoConfig()` (`isVertical = height > width`, `safeArea`, `uiScale`, `headlineSize`) so every scene adapts cleanly without duplicating animation timelines.
- **Deterministic Only:** Drive every motion strictly from `useCurrentFrame()` + `interpolate()` / `spring()`. **Never** use CSS `transition`, `requestAnimationFrame`, `setTimeout`, or `Math.random()`.

---

## Stage 3: The 5 SaaS UI Motion Primitives

Build reusable, composable primitives under `src/video/primitives/` instead of hardcoding inline keyframes everywhere:

1. **`CameraRig` (Dynamic Stage, Never Flat Screenshots)**
   - Wrap the UI mockup in a camera container with `perspective: 1200px`, animating `scale`, `translateX/Y`, and subtle 3D tilt (`rotateX` / `rotateY` clamped to `±8deg`) via spring presets:
     - **Snappy UI:** `{ damping: 18, stiffness: 220, mass: 0.8 }`
     - **Cinematic Camera:** `{ damping: 24, stiffness: 110, mass: 1.1 }`
     - **Gentle Settle:** `{ damping: 200 }` (zero overshoot for final CTA/logo)
   - Zoom (`1.25x–1.65x`) directly onto the exact control being interacted with so text stays razor-sharp even on phones.

2. **`CursorActor` (Virtual Cursor + Tactile Click)**
   - Animate `(x, y)` along eased waypoints (slight arc overshoot, never robotic straight linear lines).
   - On click frame `tClick`: trigger target hover glow `6f` prior, press cursor `scale: 1 → 0.84 → 1` over `6f`, and spawn an expanding ring ripple (`scale 0.4 → 2.2`, `opacity 0.7 → 0`) centered on the click coordinate.

3. **`SimulatedUI` (Alive Product Components)**
   - **Typing / `Cmd+K`:** Compute `visibleChars = Math.floor(interpolate(frame, [start, end], [0, text.length], { extrapolateClamp }))` + blinking caret (`Math.floor(frame / 15) % 2`).
   - **Skeleton → Data Reveal:** Crossfade shimmer blocks into real rows staggered `3–4f` apart (lead row first, never > 5 rows).
   - **KPI Counter & Toast:** Interpolate numbers with `Math.round` + `toLocaleString()`, paired with a spring-in notification pill.
   - Simplify real UI density by **40–50%** for video legibility (larger type, higher contrast, zero tiny 10px table clutter).

4. **`KineticTitle` (Lead-First Typography)**
   - Animate words/lines with `translateY(24px → 0)` + `opacity(0 → 1)` inside an `overflow: hidden` mask.
   - Lead headline moves first; badge/subtitle follows `4–6f` later with smaller travel. Never apply uniform metronome staggers across 10 elements.
   - Maintain **≥ 4.5:1 contrast** and subtle radial ambient glow / fine grain backdrop so dark-mode UI cards pop cleanly.

5. **`AudioTrack` & Micro-SFX Layer**
   - Sync short SFX cues (`whoosh` on scene/camera moves, `click` on `CursorActor` press, `pop`/`chime` on toast/KPI) via `<Sequence from={cueFrame}><Audio src={...} volume={0.45} /></Sequence>`.
   - Duck background music to `0.15–0.22` (or `0.10` under voiceover) with a `15–30f` fade-out at the end.

---

## Stage 4: Mandatory Keyframe Visual QA Loop (Before Final MP4)

**Never render a full MP4 blind.** Before final export, verify visual craft across **both** formats:

1. **Render Keyframe Stills** (4–5 key frames per format: Hook, UI Reveal, Cursor Zoom, Proof, CTA):
   ```bash
   npx remotion still src/index.ts SaasLaunch16x9 out/qa/16x9-hook.png --frame=45
   npx remotion still src/index.ts SaasLaunch16x9 out/qa/16x9-action.png --frame=340
   npx remotion still src/index.ts SaasLaunch16x9 out/qa/16x9-cta.png --frame=810
   npx remotion still src/index.ts SaasReel9x16 out/qa/9x16-action.png --frame=340
   npx remotion still src/index.ts SaasReel9x16 out/qa/9x16-cta.png --frame=810
   ```
2. **Inspect Every PNG via `read_file`** (self-audit by `office-animator` + optional visual sign-off by `office-ui-designer`):
   - [ ] Zero clipped text, zero overlapping badges, clean alignment.
   - [ ] On `9:16`, all headlines, UI focus, and captions sit strictly inside the safe zone (clear of top `220px` and bottom `380px`).
   - [ ] UI text is comfortably readable at mobile thumbnail scale.
   - [ ] Brand colors, typography, and contrast match the locked tokens.
3. **Fix & Re-Still** any failing frame before launching `npx remotion studio` for preview or `npx remotion render` for final MP4 delivery.

---

## Anti-Patterns (Instant Reject)
- PowerPoint-style bullet lists or > 10 words per frame.
- Shrinking a full desktop `16:9` dashboard down to fit `9:16` vertical video (unreadable on mobile).
- Static screenshots with only a fade-in (zero camera motion or UI interaction).
- Uniform linear easing (`linear`) on UI entrances or camera pans.
- Rendering full MP4 without checking keyframe stills via `read_file` first.
