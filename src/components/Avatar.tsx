import type { CSSProperties } from 'react'
import { MEMBERS } from '../data/seed'

interface AvatarProps {
  id: string
  size?: number
  ring?: boolean
}

export function Avatar({ id, size = 26, ring = false }: AvatarProps) {
  const member = MEMBERS[id]
  const name = member?.name ?? id
  const initials = member?.initials ?? id.slice(0, 2).toUpperCase()
  return (
    <span
      className={`avatar${ring ? ' avatar-ring' : ''}`}
      title={name}
      aria-label={name}
      style={
        {
          '--av-size': `${size}px`,
          '--av-from': member?.from ?? '#9a948a',
          '--av-to': member?.to ?? '#6b655c',
        } as CSSProperties
      }
    >
      <span aria-hidden="true">{initials}</span>
    </span>
  )
}

interface AvatarStackProps {
  ids: string[]
  max?: number
  size?: number
}

export function AvatarStack({ ids, max = 3, size = 24 }: AvatarStackProps) {
  if (ids.length === 0) return null
  const shown = ids.slice(0, max)
  const extra = ids.length - shown.length
  return (
    <div
      className="avatar-stack"
      aria-label={`Assigned to ${ids.map((id) => MEMBERS[id]?.name ?? id).join(', ')}`}
    >
      {shown.map((id) => (
        <Avatar key={id} id={id} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          className="avatar avatar-more avatar-ring"
          aria-hidden="true"
          style={{ '--av-size': `${size}px` } as CSSProperties}
        >
          +{extra}
        </span>
      )}
    </div>
  )
}
