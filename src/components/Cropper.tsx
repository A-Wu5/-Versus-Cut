import { useEffect, useMemo, useRef, useState } from 'react'
import type { Photo, Slot } from '../types'
import { clamp, drawPhoto, placement } from '../lib/render'

type Props = {
  photo: Photo
  slot: Slot
  onApply: (v: Pick<Photo, 'zoom' | 'ox' | 'oy'>) => void
  onCancel: () => void
}

const MAX_ZOOM = 6

/** Instagram-story style framing: drag to move, pinch / wheel / slider to zoom. */
export default function Cropper({ photo, slot, onApply, onCancel }: Props) {
  const [view, setView] = useState({ zoom: photo.zoom, ox: photo.ox, oy: photo.oy })
  const canvas = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())

  // Frame has the slot's exact aspect ratio, so what you see is what the poster gets.
  const { vw, vh } = useMemo(() => {
    const vh = Math.min(560, window.innerHeight * 0.6)
    const vw = Math.min(vh * (slot.w / slot.h), window.innerWidth * 0.85)
    return { vw, vh: vw * (slot.h / slot.w) }
  }, [slot])

  const normalise = (v: typeof view) => {
    const zoom = clamp(v.zoom, 1, MAX_ZOOM)
    const { ox, oy } = placement({ img: photo.img, zoom, ox: v.ox, oy: v.oy }, vw, vh)
    return { zoom, ox, oy }
  }
  const update = (fn: (v: typeof view) => typeof view) => setView((v) => normalise(fn(v)))

  useEffect(() => {
    const c = canvas.current!
    const dpr = window.devicePixelRatio || 1
    c.width = vw * dpr
    c.height = vh * dpr
    const ctx = c.getContext('2d')!
    drawPhoto(ctx, { ...photo, ...view }, 0, 0, c.width, c.height)
  }, [view, photo, vw, vh])

  useEffect(() => {
    const c = canvas.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      update((v) => ({ ...v, zoom: v.zoom * Math.exp(-e.deltaY * 0.0015) }))
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    c.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      c.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pinchDist = () => {
    const [a, b] = [...pointers.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const before = pointers.current.size === 2 ? pinchDist() : 0
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      const ratio = pinchDist() / before
      if (isFinite(ratio) && ratio > 0) update((v) => ({ ...v, zoom: v.zoom * ratio }))
    } else {
      const dx = (e.clientX - prev.x) / vw, dy = (e.clientY - prev.y) / vh
      update((v) => ({ ...v, ox: v.ox + dx, oy: v.oy + dy }))
    }
  }
  const onPointerUp = (e: React.PointerEvent) => pointers.current.delete(e.pointerId)

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" role="dialog" aria-label={`Adjust photo for ${slot.label}`}>
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-[#171a2e] p-5 shadow-2xl ring-1 ring-white/10">
        <div className="text-sm font-medium text-white/80">{slot.label}</div>
        <canvas
          ref={canvas}
          style={{ width: vw, height: vh, touchAction: 'none' }}
          className="cursor-grab rounded-md ring-2 ring-[#528bf5] active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        <label className="flex w-full items-center gap-3 text-xs text-white/60">
          <span>Zoom</span>
          <input
            type="range" min={1} max={MAX_ZOOM} step={0.01}
            value={view.zoom}
            onChange={(e) => update((v) => ({ ...v, zoom: +e.target.value }))}
            className="flex-1 accent-[#528bf5]"
          />
        </label>
        <p className="text-xs text-white/40">Drag to move · scroll or pinch to zoom</p>
        <div className="flex w-full gap-2">
          <button onClick={() => setView({ zoom: 1, ox: 0, oy: 0 })} className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">Reset</button>
          <div className="flex-1" />
          <button onClick={onCancel} className="rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10">Cancel</button>
          <button onClick={() => onApply(view)} className="rounded-lg bg-[#528bf5] px-4 py-2 text-sm font-medium text-white hover:bg-[#6a9cf7]">Apply</button>
        </div>
      </div>
    </div>
  )
}
