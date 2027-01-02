---
name: dotbook-scene-review
description: Three-layer storyboard, automated consistency verification, and independent blind third-party review workflow for adding or editing dotbook scenes, BitmapView stages, and LORE diorama specimens. Trigger whenever creating or modifying chapter YAML scenes, `*Stages.ts`, `*Sprites.ts`, `specimens/*.ts`, `books/*.ts`, or `specimenRenderer.ts`.
---

# dotbook Scene Consistency & Blind Third-Party Review Workflow

Never build a `BitmapView` diorama stage ad-hoc after writing prose without locking the storyboard cast and verifying it independently. Always follow this 3-phase workflow.

---

## Phase 1: Storyboard Contract First (Before Writing `*Stages.ts`)

When drafting or editing a scene in `contents/<book>/<chapter>.yaml`, fill in **all four storyboard fields** under `art:` alongside `modern` and `caption` BEFORE writing stage choreography:

1. `art.cast`: Exact list of entity IDs (e.g. `[person:dmitri, person:katerina, person:grushenka]`) that MUST appear as actors on the `BitmapView` stage.
   - Every character in `art.cast` must be grounded in `scene.modern` (unless the scene is an un-tagged continuation of the chapter's established protagonists, such as Kojiki island-birthing scenes 06–09).
   - Never place an off-screen or unmentioned character on stage as filler.
2. `art.setting`: Primary `place:` entity ID grounding the backdrop, lighting, weather, and props.
3. `art.alt`: Plain-language visual description matching the exact actors in `art.cast` (never mention a character who is absent from the stage).
4. `art.caption`: Short literary hook that aligns with both `modern` and the visible stage tableau.

---

## Phase 2: Single Source of Truth + Automated Gate (`pnpm test`)

1. Add the book's 16×24 isometric sprites in `app/src/stage/<book>Sprites.ts` (using `SpriteKey`/`SpriteSet` from `app/src/stage/spriteTypes.ts`).
2. Add the book's miniature diorama specimen recipes in `app/src/stage/specimens/<book>.ts` using `characterSpecimen(...)` / `customSpecimen(...)` from `app/src/stage/specimens/primitives.ts` so `BitmapView`, `EntityDex`, and `AcquireModal` share the exact same pixel art.
3. Define scenes in `app/src/stage/<book>Stages.ts` (importing `fillBlockBox`/`stackBlocks` from `app/src/stage/blockBuilders.ts`) with explicit `entityId` on actors, and optionally add `contents/<book>/graph-layout.json` for tiered `RelationGraph` coordinates & bands.
4. Bundle stages, sprites, `entityToSprite`, and specimens into a `BookStagePlugin` in `app/src/stage/books/<book>.ts` and register it once in `app/src/stage/books/registry.ts` (automatically populating `STAGE_REGISTRY`, `ISO_SPRITES`, `ENTITY_TO_SPRITE`, and `ENTITY_SPECIMENS`).
5. Run the automated verification suite (also enforced in CI):
   ```bash
   pnpm test && pnpm typecheck && pnpm build
   ```
   `scripts/stage-consistency.test.ts` automatically verifies:
   - Every `BookStagePlugin` in `books/registry.ts` has a unique `bookId` and registered stages.
   - Every scene declares `art.cast` and resolves to a registered `BlockStage`.
   - `stage.actors` matches `art.cast` 1-to-1 as a set (no mystery characters, no missing cast).
   - Every stage actor appears in `scene.modern` whenever the scene tags actor-capable characters.
   - `art.alt` does not name absent characters.
   - Every stage sprite has 1-to-1 parity with `ISO_SPRITES`, `spriteRegistry.ts`, and `ENTITY_SPECIMENS`.

---

## Phase 3: Independent Blind Third-Party Review (Semantic & Visual QA)

Static tests catch structural mismatches, not visual confusion or subtle tonal drift. Before pushing new or redesigned scenes:

1. **Capture live screenshots** of each new/edited scene using the browser subagent (showing `BitmapView`, the vertical prose/caption, and the unlocked `ずかん` specimens side by side).
2. **Define / invoke an independent reviewer subagent** with a **fresh context** (do NOT leak your design rationale or `*Stages.ts` source code). Give the reviewer ONLY:
   - The scene's YAML block (`title`, `art.caption`, `modern`, `commentary` — omit `art.cast` and `art.alt` during the blind ID step!)
   - The captured screenshot(s)
3. **Require the blind reviewer to report on 4 concrete checks**:
   - **Blind Cast Identification**: Purely from the `BitmapView` diorama + `ずかん` specimens in the screenshot, name every character standing on stage and describe what they appear to be doing. If the reviewer misidentifies or cannot tell apart any character, **FAIL** and improve silhouettes/colors/staging.
   - **Story & Caption Alignment**: Does the stage tableau (cast, emotion/emotes, lighting, weather, setting) match what `modern` and `art.caption` describe?
   - **Visual Separation**: Are characters positioned with clear separation (no overlapping silhouettes or obscured faces)?
   - **BitmapView ⇄ ずかん Impression Parity**: Do the stage sprites and `ずかん` diorama specimens instantly read as the exact same characters and places?
4. **Fix any findings** and re-run `pnpm test && pnpm typecheck && pnpm build` before committing and pushing.
