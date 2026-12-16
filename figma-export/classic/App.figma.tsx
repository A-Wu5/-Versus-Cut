import { useState, type CSSProperties } from 'react'

const canvasWidth = 1920
const canvasHeight = 1080
const assetPathPrefix = '/assets'

type Artwork = {
  node: string
  file: string
  x: number
  y: number
  width: number
}

const backgroundArt: Artwork[] = [
  { node: '1:137', file: 'eaca63b61c1dccba.svg', x: 2, y: 2, width: 1916.5 },
  { node: '1:149', file: 'eaca63b61c1dccba.svg', x: 0, y: 980, width: 1916.5 },
  { node: '1:143', file: '41d5b2272ba2424d.svg', x: 1012.52, y: 93.92, width: 905.526 },
  { node: '1:146', file: 'edc6119c91f63bc9.svg', x: 3.25, y: 96.66, width: 901.36 },
  { node: '1:150', file: '1c581dc922b9f207.svg', x: 1341.086, y: 1198.907, width: 0.247788 },
]

const dividerArt: Artwork[] = [
  { node: '1:140', file: '5d4cb73711c0a688.svg', x: 944.99, y: 505.72, width: 0.232301 },
  { node: '1:141', file: 'c3c6bb30f7023489.svg', x: 952.3, y: 14.956, width: 45.0429 },
  { node: '1:142', file: 'cf6daccbcffaadc3.svg', x: 924.37, y: 581.39, width: 82.456 },
]

const playerSlots = [
  { id: 'leftOne', node: '1:147', x: 56, side: 'left', delay: 0 },
  { id: 'leftTwo', node: '1:148', x: 473, side: 'left', delay: 110 },
  { id: 'rightOne', node: '1:144', x: 1057, side: 'right', delay: 110, placeholder: '29f89dd640f9d2db.svg' },
  { id: 'rightTwo', node: '1:145', x: 1474, side: 'right', delay: 0 },
] as const

type PlayerImage = { src: string; alt: string }
type PlayerImages = Partial<Record<(typeof playerSlots)[number]['id'], PlayerImage>>

const horizontal = (pixels: number) => `${(pixels / canvasWidth) * 100}%`
const vertical = (pixels: number) => `${(pixels / canvasHeight) * 100}%`

function DesignArtwork({ node, file, x, y, width }: Artwork) {
  return (
    <img
      data-node-id={node}
      src={`${assetPathPrefix}/${file}`}
      alt=""
      draggable={false}
      className="pointer-events-none absolute block h-auto max-w-none select-none"
      style={{ left: horizontal(x), top: vertical(y), width: horizontal(width) }}
    />
  )
}

function PlayerPortrait({ src, alt }: PlayerImage) {
  const [failed, setFailed] = useState(false)

  return failed ? (
    <span className="sr-only">{alt} (image unavailable)</span>
  ) : (
    <img
      src={src}
      alt={alt}
      className="absolute inset-0 size-full object-cover"
      onError={() => setFailed(true)}
    />
  )
}

function PlayerSlot({ slot, player }: { slot: (typeof playerSlots)[number]; player?: PlayerImage }) {
  const entryOffset = slot.side === 'left' ? -(slot.x + 389) : canvasWidth - slot.x
  const style: CSSProperties & { '--player-entry-offset': string } = {
    left: horizontal(slot.x),
    top: vertical(96),
    width: horizontal(389),
    height: vertical(859),
    '--player-entry-offset': `${(entryOffset / canvasWidth) * 100}cqw`,
  }

  return (
    <div
      data-node-id={slot.node}
      className="absolute overflow-hidden bg-[#d9d9d9] motion-safe:animate-[matchup-slide_540ms_cubic-bezier(0.16,1,0.3,1)_backwards]"
      style={{ ...style, animationDelay: `${slot.delay}ms` }}
    >
      {'placeholder' in slot && (
        <img
          src={`${assetPathPrefix}/${slot.placeholder}`}
          alt=""
          className="absolute inset-0 block h-auto w-full"
        />
      )}
      {player && <PlayerPortrait key={player.src} {...player} />}
    </div>
  )
}

export default function App({ players = {} }: { players?: PlayerImages } = {}) {
  return (
    <main aria-label="Player matchup" className="grid min-h-dvh place-items-center bg-[#0d0f1c]">
      <div
        data-node-id="1:136"
        className="relative isolate aspect-video w-full max-w-[177.7778dvh] overflow-hidden [container-type:inline-size]"
      >
        {backgroundArt.map((art) => <DesignArtwork key={art.node} {...art} />)}
        <div data-node-id="1:138">
          <p
            data-node-id="1:139"
            className="absolute m-0 font-normal leading-[normal] not-italic text-[#ffb1b1] motion-safe:animate-[matchup-pop_240ms_ease-out_480ms_backwards]"
            style={{
              left: horizontal(891),
              top: vertical(14.9558 + 1055.79956 * 0.4348),
              width: horizontal(137),
              fontFamily: '"Jersey 25:Regular", monospace',
              fontSize: 'calc(128 / 1920 * 100cqw)',
            }}
          >
            VS
          </p>
          {dividerArt.map((art) => <DesignArtwork key={art.node} {...art} />)}
        </div>
        {playerSlots.map((slot) => <PlayerSlot key={slot.id} slot={slot} player={players[slot.id]} />)}
      </div>
    </main>
  )
}
