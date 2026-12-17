import { useCountUp } from '../hooks/useCountUp'

interface ProgressRingProps {
  value: number
  size?: number
  stroke?: number
}

export function ProgressRing({ value, size = 60, stroke = 6 }: ProgressRingProps) {
  const animated = useCountUp(value, 1100)
  const clamped = Math.min(100, Math.max(0, animated))
  const shown = Math.round(clamped)
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)
  const center = size / 2
  const angle = (clamped / 100) * Math.PI * 2 - Math.PI / 2
  const markerX = center + radius * Math.cos(angle)
  const markerY = center + radius * Math.sin(angle)
  return (
    <div
      className="ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value}% of subtasks complete`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF8A57" />
            <stop offset="55%" stopColor="#FF5A36" />
            <stop offset="100%" stopColor="#F2BA4B" />
          </linearGradient>
        </defs>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={stroke}
        />
        <circle
          className="ring-arc"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#ring-gradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
        />
        {clamped > 1 && (
          <circle
            className="ring-marker"
            cx={markerX}
            cy={markerY}
            r={stroke / 2 + 0.6}
            fill="#fffdf8"
            stroke="#FF5A36"
            strokeWidth={2.2}
          />
        )}
      </svg>
      <span className="ring-value" aria-hidden="true">
        {shown}
        <small>%</small>
      </span>
    </div>
  )
}
