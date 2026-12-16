import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import type { Content, Design } from '../types'
import { ensureFonts } from './fonts'

export function download(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

function makeCanvas(design: Design) {
  const c = document.createElement('canvas')
  c.width = design.width
  c.height = design.height
  return { c, ctx: c.getContext('2d')! }
}

const loadFonts = (content: Content) =>
  ensureFonts(['Jersey 25', content.text.family], 'VS' + content.names.map((n) => n?.text ?? '').join(''))

/** Full-resolution PNG of the finished poster (last animation frame). */
export async function renderPng(design: Design, content: Content): Promise<Blob> {
  await loadFonts(content)
  const { c, ctx } = makeCanvas(design)
  design.draw(ctx, design.durationMs, content)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'))
}

// ---- Video ----------------------------------------------------------------

const offlineSupported = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'
const realtimeSupported = typeof MediaRecorder !== 'undefined'
/** 'offline' = exact frame-by-frame MP4; 'realtime' = fallback that records the screen canvas. */
export const videoMode: 'offline' | 'realtime' | null = offlineSupported ? 'offline' : realtimeSupported ? 'realtime' : null

const FPS = 60
// H.264 High / Main / Baseline at level 4.2 (enough for 1080p60)
const H264 = ['avc1.64002A', 'avc1.4D402A', 'avc1.42002A']

/**
 * Renders every frame at an exact timestamp and encodes it with WebCodecs, then wraps it in an MP4.
 * Doesn't depend on the tab being visible and usually finishes faster than real time.
 */
async function renderVideoOffline(design: Design, content: Content, holdMs: number, onProgress: (f: number) => void) {
  const { width, height } = design
  let config: VideoEncoderConfig | undefined
  for (const codec of H264) {
    const cfg: VideoEncoderConfig = { codec, width, height, bitrate: 16_000_000, framerate: FPS }
    if ((await VideoEncoder.isConfigSupported(cfg)).supported) { config = cfg; break }
  }
  if (!config) throw new Error('This browser has no H.264 encoder available.')

  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width, height }, fastStart: 'in-memory' })
  let failure: Error | undefined
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { failure = e },
  })
  encoder.configure(config)

  const { c, ctx } = makeCanvas(design)
  const frames = Math.ceil(((design.durationMs + holdMs) / 1000) * FPS) + 1
  for (let i = 0; i < frames; i++) {
    design.draw(ctx, Math.min((i * 1000) / FPS, design.durationMs), content)
    const frame = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    encoder.encode(frame, { keyFrame: i % FPS === 0 })
    frame.close()
    if (failure) throw failure
    if (i % 6 === 0) {
      onProgress(i / frames)
      // Let the UI repaint and the encoder drain so memory stays flat.
      while (encoder.encodeQueueSize > 12) await new Promise((r) => setTimeout(r, 4))
      await new Promise((r) => setTimeout(r, 0))
    }
  }
  await encoder.flush()
  muxer.finalize()
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' }
}

/** Fallback for browsers without WebCodecs (e.g. Firefox): plays the animation live and records it. */
async function renderVideoRealtime(design: Design, content: Content, holdMs: number, onProgress: (f: number) => void) {
  const types = [['video/mp4;codecs=avc1', 'mp4'], ['video/webm;codecs=vp9', 'webm'], ['video/webm', 'webm']] as const
  const found = types.find(([m]) => MediaRecorder.isTypeSupported(m))
  if (!found) throw new Error('This browser cannot record video. Try Chrome, Edge or Safari.')
  const [mimeType, ext] = found
  const { c, ctx } = makeCanvas(design)
  design.draw(ctx, 0, content)
  const recorder = new MediaRecorder(c.captureStream(60), { mimeType, videoBitsPerSecond: 16_000_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const stopped = new Promise<void>((res) => (recorder.onstop = () => res()))
  const total = design.durationMs + holdMs
  recorder.start()
  await new Promise<void>((done) => {
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(now - t0, total)
      design.draw(ctx, Math.min(t, design.durationMs), content)
      onProgress(t / total)
      if (t < total) requestAnimationFrame(tick)
      else setTimeout(done, 150)
    }
    requestAnimationFrame(tick)
  })
  recorder.stop()
  await stopped
  return { blob: new Blob(chunks, { type: mimeType.split(';')[0] }), ext }
}

export async function renderVideo(design: Design, content: Content, holdMs: number, onProgress: (f: number) => void) {
  await loadFonts(content)
  return videoMode === 'offline'
    ? renderVideoOffline(design, content, holdMs, onProgress)
    : renderVideoRealtime(design, content, holdMs, onProgress)
}
