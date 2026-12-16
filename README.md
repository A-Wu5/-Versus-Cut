# Versus Poster Maker

Upload player photos, frame them Instagram-style, save a PNG or an animated video of a Street Fighter-style "versus" intro.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## How it works

Everything on screen is drawn on one `<canvas>` by a **design** (`src/designs/<name>/`).
The live preview, the PNG export and the video export all call the same `design.draw(ctx, t, photos)`,
so what you see is exactly what you save.

- `src/types.ts` - the `Design` interface (size, duration, slots, `draw`)
- `src/lib/render.ts` - shared helpers: crop math, `drawPhoto`, easing, drawing Figma artwork
- `src/components/Cropper.tsx` - drag / pinch / wheel / slider framing
- `src/lib/export.ts` - PNG (`toBlob`) and MP4. Video is rendered **offline**: every frame is drawn at an exact timestamp, encoded with WebCodecs (`VideoEncoder`) and wrapped by `mp4-muxer`, so the tab doesn't need to stay visible. Browsers without WebCodecs (Firefox) fall back to real-time recording.
- Player names: `nameBox` / `drawName` in `src/lib/render.ts`. A design only supplies each slot's `nameAnchor` and calls `drawName` with the same slide-in offset as the photo.

## Using Figma output (and repeating it for new designs)

Figma's code export is a **starting point, not a drop-in**. It gives you:

| Figma gives you | What we do with it |
| --- | --- |
| Exact positions / sizes (`App.tsx`) | Copy the numbers into the design's `index.ts` |
| Animation timings & easing | Re-create in `draw(ctx, t, ...)` (see `classic/index.ts`) |
| Artwork as SVG (`assets/`) | `npm run figma:classic` converts them to canvas paths |
| Fonts / colours | Install the font via `@fontsource/...`, copy hex colours |

Workflow for a new design ("Lightning Versus", say):

1. Design it in Figma with grey **rectangles as the photo placeholders**. Name them (`leftOne`, ...).
2. Export the code (zip `src` + `assets`). Put them in `figma-export/lightning/`.
3. Add `src/designs/lightning/index.ts` implementing `Design` (copy `classic/` as a template):
   slots = the placeholder rectangles' x/y/w/h, artwork = list of `{svg, x, y, w}`.
4. Convert the SVGs: `node scripts/figma-to-paths.mjs figma-export/lightning/assets src/designs/lightning/artwork.generated.ts`
   (add an npm script like `figma:classic` if you like). Do **not** use the raw SVGs at runtime:
   Figma writes gradients as `foreignObject`, which breaks canvas export.
5. Register it in `src/designs/index.ts`. It appears in the Design picker automatically.

`figma-export/classic/` holds the original files for reference; the app doesn't import them.
