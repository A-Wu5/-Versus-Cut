export type ArtPath = {
  d: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  conic?: { cx: number; cy: number; start: number; stops: [number, string][] }
}
export type ArtShape = { w: number; h: number; paths: ArtPath[] }

/** A user photo plus how it is framed inside a slot (Instagram-style crop). */
export type Photo = {
  img: HTMLImageElement
  url: string
  name: string
  zoom: number // 1 = image just covers the slot
  ox: number // pan offset as a fraction of slot width (0 = centred)
  oy: number // pan offset as a fraction of slot height
}
/** Photos by slot position (same order as design.slots), so they survive switching designs. */
export type Photos = (Photo | undefined)[]

export type Slot = {
  id: string; label: string; x: number; y: number; w: number; h: number
  /** Centre of the player-name text before the user drags it (design pixels). */
  nameAnchor: { x: number; y: number }
}

/** A player name. dx/dy = how far the user dragged it from the slot's default anchor (design px). */
export type NameTag = { text: string; dx: number; dy: number }
export type TextStyle = { family: string; size: number }

/** Everything the user supplied; this is all a design needs to draw a frame. */
export type Content = { photos: Photos; names: (NameTag | undefined)[]; text: TextStyle }

/** To add a design: implement this, then register it in src/designs/index.ts. */
export type Design = {
  id: string
  name: string
  description: string
  width: number
  height: number
  /** Length of the intro animation; the last frame is the finished poster. */
  durationMs: number
  slots: Slot[]
  /** Draw one frame at time t (ms). Must be pure: same inputs, same pixels. */
  draw(ctx: CanvasRenderingContext2D, t: number, content: Content): void
}
