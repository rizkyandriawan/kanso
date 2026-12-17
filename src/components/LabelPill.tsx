import type { CSSProperties } from 'react'
import type { LabelDef, Priority } from '../types'
import { PRIORITY_META } from '../data/seed'

export function LabelPill({ label }: { label: LabelDef }) {
  return (
    <span
      className="label-pill"
      style={{ '--label-color': label.color } as CSSProperties}
    >
      <span className="label-dot" aria-hidden="true" />
      {label.name}
    </span>
  )
}

export function PriorityFlag({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority]
  return (
    <span
      className={`priority-flag priority-${priority}`}
      style={{ '--priority-color': meta.color } as CSSProperties}
    >
      <span className="priority-dot" aria-hidden="true" />
      {meta.label}
    </span>
  )
}
