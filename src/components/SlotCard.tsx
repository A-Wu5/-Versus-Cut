import { useEffect, useRef } from 'react'
import type { NameTag, Photo, Slot } from '../types'
import { PLACEHOLDER, drawPhoto } from '../lib/render'

type Props = {
  slot: Slot
  photo?: Photo
  name?: NameTag
  onUpload: () => void
  onAdjust: () => void
  onRemove: () => void
  onName: (text: string) => void
  onResetName: () => void
}

export default function SlotCard({ slot, photo, name, onUpload, onAdjust, onRemove, onName, onResetName }: Props) {
  const thumb = useRef<HTMLCanvasElement>(null)
  const tw = 48, th = Math.round(48 * (slot.h / slot.w))

  useEffect(() => {
    const ctx = thumb.current!.getContext('2d')!
    if (photo) drawPhoto(ctx, photo, 0, 0, tw * 2, th * 2)
    else { ctx.fillStyle = PLACEHOLDER; ctx.fillRect(0, 0, tw * 2, th * 2) }
  }, [photo, tw, th])

  const moved = !!name && (name.dx !== 0 || name.dy !== 0)

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
      <div className="flex items-center gap-3">
        <canvas ref={thumb} width={tw * 2} height={th * 2} style={{ width: tw, height: th }} className="shrink-0 rounded" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{slot.label}</div>
          <div className="truncate text-xs text-white/50">{photo ? photo.name : 'No photo yet'}</div>
        </div>
        {photo ? (
          <div className="flex gap-1">
            <button onClick={onAdjust} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20">Adjust</button>
            <button onClick={onUpload} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20">Replace</button>
            <button onClick={onRemove} aria-label={`Remove photo for ${slot.label}`} className="rounded-lg px-2 py-1.5 text-xs text-white/50 hover:bg-white/10">✕</button>
          </div>
        ) : (
          <button onClick={onUpload} className="rounded-lg bg-[#528bf5] px-3 py-1.5 text-xs font-medium hover:bg-[#6a9cf7]">Upload</button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          value={name?.text ?? ''}
          onChange={(e) => onName(e.target.value)}
          maxLength={30}
          placeholder="Player name"
          aria-label={`Name for ${slot.label}`}
          className="min-w-0 flex-1 rounded-lg bg-black/30 px-3 py-1.5 text-sm placeholder:text-white/30 ring-1 ring-white/10"
        />
        {moved && <button onClick={onResetName} className="shrink-0 text-xs text-[#8fb1fa] hover:underline">Reset position</button>}
      </div>
    </div>
  )
}
