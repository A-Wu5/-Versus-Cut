export const FONTS = [
  'Bebas Neue', 'Anton', 'Russo One', 'Orbitron', 'Bangers', 'Permanent Marker', 'Press Start 2P', 'Jersey 25',
]

/** Canvas can't draw a web font until the browser has loaded it for the characters used. */
export function ensureFonts(families: string[], text: string) {
  return Promise.all([...new Set(families)].map((f) => document.fonts.load(`64px "${f}"`, text || 'VS')))
}
