import type { Design, Slot } from "../../types";
import {
  clamp,
  cubicBezier,
  drawArt,
  drawName,
  drawSlot,
} from "../../lib/render";
import { artwork } from "./artwork.generated";

// Layout + timings below are lifted from the Figma export (figma-export/classic/App.figma.tsx).
const W = 1920;
const H = 1080;
const SLOT_W = 389;
const SLOT_H = 859;
const SLOT_Y = 96;

const art = (key: string, x: number, y: number, w: number) => ({
  shape: artwork[key],
  x,
  y,
  w,
});
const background = [
  art("eaca63b61c1dccba", 2, 2, 1916.5), // top bar
  art("eaca63b61c1dccba", 0, 980, 1916.5), // bottom bar
  art("41d5b2272ba2424d", 1012.52, 93.92, 905.526), // right circle
  art("edc6119c91f63bc9", 3.25, 96.66, 901.36), // left circle
];
const divider = [
  art("5d4cb73711c0a688", 944.99, 505.72, 0.232301),
  art("c3c6bb30f7023489", 952.3, 14.956, 45.0429),
  art("cf6daccbcffaadc3", 924.37, 581.39, 82.456),
];

type ClassicSlot = Slot & { side: "left" | "right"; delay: number };
const slots: ClassicSlot[] = [
  {
    id: "leftOne",
    label: "Left team · Player 1",
    x: 56,
    side: "left",
    delay: 0,
  },
  {
    id: "leftTwo",
    label: "Left team · Player 2",
    x: 473,
    side: "left",
    delay: 110,
  },
  {
    id: "rightOne",
    label: "Right team · Player 1",
    x: 1057,
    side: "right",
    delay: 110,
  },
  {
    id: "rightTwo",
    label: "Right team · Player 2",
    x: 1474,
    side: "right",
    delay: 0,
  },
].map((s) => ({
  ...(s as Omit<ClassicSlot, "y" | "w" | "h" | "nameAnchor">),
  y: SLOT_Y,
  w: SLOT_W,
  h: SLOT_H,
  nameAnchor: { x: s.x + SLOT_W / 2, y: 1030 }, // middle of the black bottom bar, under the photo
}));

const SLIDE_MS = 540;
const slideEase = cubicBezier(0.16, 1, 0.3, 1);
const easeOut = cubicBezier(0, 0, 0.58, 1);
const VS_DELAY = 480;
const VS_MS = 240;

function drawVS(ctx: CanvasRenderingContext2D, t: number) {
  const k = (t - VS_DELAY) / VS_MS;
  if (k <= 0) return;
  // keyframes: 0% {opacity 0, scale .82} -> 65% {1, 1.08} -> 100% {1, 1}
  const first = clamp(k / 0.65, 0, 1);
  const second = clamp((k - 0.65) / 0.35, 0, 1);
  const opacity = easeOut(first);
  const scale =
    k < 0.65
      ? 0.82 + (1.08 - 0.82) * easeOut(first)
      : 1.08 + (1 - 1.08) * easeOut(second);

  ctx.save();
  ctx.font = '128px "Jersey 25", monospace';
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText("VS");
  const asc = m.fontBoundingBoxAscent,
    desc = m.fontBoundingBoxDescent;
  const left = 891,
    top = 14.9558 + 1055.79956 * 0.4348,
    boxW = 137;
  ctx.globalAlpha = opacity;
  ctx.translate(left + boxW / 2, top + (asc + desc) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(left + boxW / 2), -(top + (asc + desc) / 2));
  ctx.fillStyle = "#ffb1b1";
  ctx.fillText("VS", left, top + asc);
  ctx.restore();
}

export const classic: Design = {
  id: "classic",
  name: "Classic Versus",
  description: "Two players per side slide in from the edges, then VS pops in.",
  width: W,
  height: H,
  durationMs: 720, // slides end at 650ms, VS pop at 720ms
  slots,
  draw(ctx, t, { photos, names, text }) {
    ctx.fillStyle = "#0d0f1c";
    ctx.fillRect(0, 0, W, H);
    for (const a of background) drawArt(ctx, a.shape, a.x, a.y, a.w);
    drawVS(ctx, t);
    for (const a of divider) drawArt(ctx, a.shape, a.x, a.y, a.w);
    // Photos and names share one offset per slot, so each name rides in with its photo.
    const offsets = slots.map((s) => {
      const entry = s.side === "left" ? -(s.x + SLOT_W) : W - s.x;
      return entry * (1 - slideEase(clamp((t - s.delay) / SLIDE_MS, 0, 1)));
    });
    slots.forEach((s, i) => drawSlot(ctx, s, photos[i], offsets[i]));
    slots.forEach((s, i) => drawName(ctx, s, names[i], text, offsets[i]));
  },
};
