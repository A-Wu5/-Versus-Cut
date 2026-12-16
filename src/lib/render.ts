import type { ArtShape, NameTag, Photo, Slot, TextStyle } from '../types'

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** CSS-style cubic-bezier easing, so Figma/CSS timings port 1:1. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const bez = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0, hi = 1
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2
      if (bez(x1, x2, mid) < x) lo = mid
      else hi = mid
    }
    return bez(y1, y2, (lo + hi) / 2)
  }
}

const pathCache = new WeakMap<object, Path2D>()

/** Draws Figma-exported artwork (see scripts/figma-to-paths.mjs) at x,y scaled to `width`. */
export function drawArt(ctx: CanvasRenderingContext2D, art: ArtShape, x: number, y: number, width: number) {
  const s = width / art.w
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  for (const p of art.paths) {
    let path = pathCache.get(p)
    if (!path) pathCache.set(p, (path = new Path2D(p.d)))
    if (p.conic) {
      const g = ctx.createConicGradient(p.conic.start, p.conic.cx, p.conic.cy)
      p.conic.stops.forEach(([o, c]) => g.addColorStop(o, c))
      ctx.fillStyle = g
      ctx.fill(path)
    } else {
      if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(path) }
      if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.strokeWidth ?? 1; ctx.stroke(path) }
    }
  }
  ctx.restore()
}

/** Where the photo sits inside a w x h frame, clamped so it always covers the frame. */
export function placement(p: Pick<Photo, 'img' | 'zoom' | 'ox' | 'oy'>, w: number, h: number) {
  const iw = p.img.naturalWidth, ih = p.img.naturalHeight
  const s = Math.max(w / iw, h / ih) * p.zoom
  const dw = iw * s, dh = ih * s
  const mx = (dw - w) / 2 / w, my = (dh - h) / 2 / h
  const ox = clamp(p.ox, -mx, mx), oy = clamp(p.oy, -my, my)
  return { x: w / 2 + ox * w - dw / 2, y: h / 2 + oy * h - dh / 2, w: dw, h: dh, ox, oy }
}

/** Draws a photo cropped into the frame at x,y,w,h. Used by the poster AND the cropper. */
export function drawPhoto(ctx: CanvasRenderingContext2D, p: Photo, x: number, y: number, w: number, h: number) {
  const pl = placement(p, w, h)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(p.img, x + pl.x, y + pl.y, pl.w, pl.h)
  ctx.restore()
}

export const PLACEHOLDER = '#d9d9d9'

/** Draws a slot (photo or grey placeholder), optionally shifted horizontally for slide-in animation. */
export function drawSlot(ctx: CanvasRenderingContext2D, slot: Slot, photo: Photo | undefined, dx = 0) {
  ctx.save()
  ctx.translate(dx, 0)
  if (photo) drawPhoto(ctx, photo, slot.x, slot.y, slot.w, slot.h)
  else { ctx.fillStyle = PLACEHOLDER; ctx.fillRect(slot.x, slot.y, slot.w, slot.h) }
  ctx.restore()
}

// ---- Player names ---------------------------------------------------------

export const NAME_COLOR = '#ffffff'
const fontString = (s: TextStyle) => `${s.size}px "${s.family}", sans-serif`

/** Where a name sits (centre + box). Names wider than their slot shrink to fit it. */
export function nameBox(ctx: CanvasRenderingContext2D, slot: Slot, tag: NameTag, style: TextStyle) {
  ctx.save()
  ctx.font = fontString(style)
  const w = ctx.measureText(tag.text).width
  ctx.restore()
  const scale = Math.min(1, slot.w / (w || 1))
  const bw = w * scale, bh = style.size * scale * 1.15
  const cx = slot.nameAnchor.x + tag.dx, cy = slot.nameAnchor.y + tag.dy
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy, scale }
}

/** Draws a player name; dx is the same slide-in offset the slot's photo uses. */
export function drawName(ctx: CanvasRenderingContext2D, slot: Slot, tag: NameTag | undefined, style: TextStyle, dx = 0) {
  if (!tag || !tag.text.trim()) return
  const b = nameBox(ctx, slot, tag, style)
  ctx.save()
  ctx.translate(dx + b.cx, b.cy)
  ctx.scale(b.scale, b.scale)
  ctx.font = fontString(style)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = style.size * 0.1
  ctx.strokeStyle = 'rgba(0,0,0,0.7)' // keeps the name readable if dragged over a photo
  ctx.strokeText(tag.text, 0, 0)
  ctx.fillStyle = NAME_COLOR
  ctx.fillText(tag.text, 0, 0)
  ctx.restore()
}
