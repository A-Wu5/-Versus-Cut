import { useEffect, useRef } from 'react'
import type { Content, Design } from '../types'
import { clamp, nameBox } from '../lib/render'

const SNAP = 10 // design px: names snap back to their default spot when this close

type Props = {
  design: Design
  content: Content
  playKey: number // bump to replay the intro animation
  fontVersion: number // bump when a web font finishes loading so text is redrawn
  onSlotClick: (index: number) => void
  onNameMove: (index: number, dx: number, dy: number) => void
}

type Drag = { i: number; px: number; py: number; dx0: number; dy0: number; snapX: boolean; snapY: boolean }

export default function PosterCanvas({ design, content, playKey, fontVersion, onSlotClick, onNameMove }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const contentRef = useRef(content)
  const tRef = useRef(design.durationMs)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  const render = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const c = contentRef.current
    design.draw(ctx, tRef.current, c)
    const d = drag.current
    if (!d) return
    // Preview-only helpers (never exported): outline + Instagram-style snap guides.
    const slot = design.slots[d.i]
    const b = nameBox(ctx, slot, c.names[d.i]!, c.text)
    ctx.save()
    ctx.strokeStyle = '#528bf5'
    ctx.lineWidth = 3
    ctx.setLineDash([12, 10])
    ctx.strokeRect(b.x - 10, b.y - 6, b.w + 20, b.h + 12)
    if (d.snapX) { ctx.beginPath(); ctx.moveTo(slot.nameAnchor.x, 0); ctx.lineTo(slot.nameAnchor.x, design.height); ctx.stroke() }
    if (d.snapY) { ctx.beginPath(); ctx.moveTo(0, slot.nameAnchor.y); ctx.lineTo(design.width, slot.nameAnchor.y); ctx.stroke() }
    ctx.restore()
  }

  // Edits (photos, names, font): redraw at the current moment without replaying the intro.
  useEffect(() => {
    contentRef.current = content
    render()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, design, fontVersion])

  // Play the intro (on mount, on Replay, when the design changes).
  useEffect(() => {
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      tRef.current = Math.min(now - t0, design.durationMs)
      render()
      if (tRef.current < design.durationMs) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey, design, fontVersion])

  const toDesign = (e: React.PointerEvent | React.MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * design.width, y: ((e.clientY - r.top) / r.height) * design.height }
  }

  /** Topmost name under the pointer (names resting position = end of the animation). */
  const hitName = (x: number, y: number) => {
    const ctx = canvas.current!.getContext('2d')!
    for (let i = design.slots.length - 1; i >= 0; i--) {
      const tag = contentRef.current.names[i]
      if (!tag?.text.trim()) continue
      const b = nameBox(ctx, design.slots[i], tag, contentRef.current.text)
      if (x >= b.x - 12 && x <= b.x + b.w + 12 && y >= b.y - 12 && y <= b.y + b.h + 12) return i
    }
    return -1
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toDesign(e)
    const i = hitName(p.x, p.y)
    if (i < 0) return
    const tag = contentRef.current.names[i]!
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { i, px: p.x, py: p.y, dx0: tag.dx, dy0: tag.dy, snapX: false, snapY: false }
    render()
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toDesign(e)
    const d = drag.current
    if (!d) {
      e.currentTarget.style.cursor = hitName(p.x, p.y) >= 0 ? 'move' : 'pointer'
      return
    }
    const a = design.slots[d.i].nameAnchor
    let dx = clamp(d.dx0 + p.x - d.px, -a.x, design.width - a.x)
    let dy = clamp(d.dy0 + p.y - d.py, -a.y, design.height - a.y)
    d.snapX = Math.abs(dx) < SNAP
    d.snapY = Math.abs(dy) < SNAP
    if (d.snapX) dx = 0
    if (d.snapY) dy = 0
    onNameMove(d.i, dx, dy)
  }

  const endDrag = () => {
    if (!drag.current) return
    drag.current = null
    suppressClick.current = true // the click that follows a name drag must not open a slot
    render()
  }

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClick.current) { suppressClick.current = false; return }
    const p = toDesign(e)
    const i = design.slots.findIndex((s) => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h)
    if (i >= 0) onSlotClick(i)
  }

  return (
    <canvas
      ref={canvas}
      width={design.width}
      height={design.height}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={onClick}
      style={{ touchAction: 'none' }}
      className="block aspect-video w-full cursor-pointer rounded-lg bg-[#0d0f1c] shadow-2xl ring-1 ring-white/10"
      aria-label={`${design.name} poster preview. Click a player slot to add or adjust a photo; drag a player name to reposition it.`}
    />
  )
}
