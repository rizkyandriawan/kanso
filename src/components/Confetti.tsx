import type { CSSProperties } from 'react'

export interface Burst {
  id: string
  x: number
  y: number
}

const COLORS = ['#FF5A36', '#F2BA4B', '#4F6BED', '#1E9E6E', '#D9488F', '#8B5CF6', '#FF8A57']
const PIECES = 20

export function Confetti({ bursts }: { bursts: Burst[] }) {
  return (
    <div className="confetti-layer" aria-hidden="true">
      {bursts.map((burst) => (
        <div key={burst.id} className="confetti-burst" style={{ left: burst.x, top: burst.y }}>
          {Array.from({ length: PIECES }).map((_, index) => {
            const seed = (burst.id.charCodeAt(burst.id.length - 1) || 7) + index * 17
            const angle = (index / PIECES) * Math.PI * 2 + (seed % 9) * 0.09
            const distance = 58 + ((seed * 13) % 68)
            const dx = Math.cos(angle) * distance
            const dy = Math.sin(angle) * distance - 30
            const rot = (index % 2 === 0 ? 1 : -1) * (160 + ((seed * 7) % 190))
            const delay = (index % 4) * 14
            return (
              <span
                key={index}
                className={`confetti-piece piece-${index % 3}`}
                style={
                  {
                    '--dx': `${dx.toFixed(1)}px`,
                    '--dy': `${dy.toFixed(1)}px`,
                    '--rot': `${rot}deg`,
                    '--color': COLORS[index % COLORS.length],
                    '--delay': `${delay}ms`,
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
