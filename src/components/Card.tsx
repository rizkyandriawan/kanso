import type { CSSProperties, MouseEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Flame,
  ListChecks,
  MessageCircle,
} from 'lucide-react'
import type { Card } from '../types'
import { COVERS } from '../data/covers'
import { LABELS } from '../data/seed'
import { daysUntil, formatDueLabel } from '../lib/date'
import { AvatarStack } from './Avatar'
import { LabelPill } from './LabelPill'

interface CardViewProps {
  card: Card
  isDone?: boolean
  overlay?: boolean
  index?: number
  onOpen?: (cardId: string) => void
}

export function CardView({
  card,
  isDone = false,
  overlay = false,
  index = 0,
  onOpen,
}: CardViewProps) {
  const label = LABELS[card.labelId] ?? LABELS.product
  const cover = card.cover ? COVERS[card.cover] : null
  const doneCount = card.checklist.filter((item) => item.done).length
  const totalCount = card.checklist.length
  const checkPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0
  const dueDiff = card.dueDate ? daysUntil(card.dueDate) : null
  const dueClass =
    dueDiff === null
      ? ''
      : isDone
        ? ' is-done'
        : dueDiff < 0
          ? ' is-overdue'
          : dueDiff === 0
            ? ' is-today'
            : ''
  const title = card.title || 'Untitled task'
  const style = { '--label-color': label.color, '--card-index': index } as CSSProperties

  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onOpen?.(card.id)
  }

  const renderOpenButton = (extraClass = '') => {
    if (overlay || !onOpen) return null
    return (
      <button
        type="button"
        className={`card-open${extraClass}`}
        aria-label={`Open ${title}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={handleOpen}
      >
        <ArrowUpRight size={15} strokeWidth={2.5} aria-hidden="true" />
      </button>
    )
  }

  return (
    <article
      className={`card${cover ? ' has-cover' : ''}${overlay ? ' is-overlay' : ''}`}
      style={style}
      aria-label={title}
    >
      {cover && (
        <div className="card-cover">
          <img src={cover.src} alt="" draggable={false} loading="lazy" />
          <span className="cover-shade" aria-hidden="true" />
          <span className="cover-label">
            <span className="label-dot" aria-hidden="true" />
            {label.name}
          </span>
          {renderOpenButton(' on-cover')}
        </div>
      )}

      <div className="card-body">
        {!cover && (
          <div className="card-top">
            <div className="card-top-left">
              <LabelPill label={label} />
              {card.priority === 'high' && (
                <span className="high-flag">
                  <Flame size={11} strokeWidth={2.5} aria-hidden="true" />
                  High
                </span>
              )}
            </div>
            {renderOpenButton()}
          </div>
        )}

        {cover && card.priority === 'high' && (
          <div className="card-top cover-top">
            <span className="high-flag">
              <Flame size={11} strokeWidth={2.5} aria-hidden="true" />
              High priority
            </span>
            <span className="card-top-spacer" />
          </div>
        )}

        <h3 className="card-title">{title}</h3>
        {card.description && <p className="card-desc">{card.description}</p>}

        {totalCount > 0 && (
          <div className="card-checklist" title={`${doneCount} of ${totalCount} subtasks done`}>
            <ListChecks size={13} strokeWidth={2.3} aria-hidden="true" />
            <div className="checklist-track">
              <span
                className={doneCount === totalCount ? 'is-complete' : ''}
                style={{ width: `${checkPct}%` }}
              />
            </div>
            <span className={`checklist-count${doneCount === totalCount ? ' is-complete' : ''}`}>
              {doneCount === totalCount && <Check size={11} strokeWidth={3.2} aria-hidden="true" />}
              {doneCount}/{totalCount}
            </span>
          </div>
        )}

        {(card.dueDate || card.comments.length > 0 || card.assigneeIds.length > 0) && (
          <div className="card-foot">
            <div className="card-meta">
              {card.dueDate && (
                <span className={`meta-chip due-chip${dueClass}`}>
                  {isDone ? (
                    <Check size={12} strokeWidth={2.8} aria-hidden="true" />
                  ) : (
                    <CalendarDays size={12} strokeWidth={2.3} aria-hidden="true" />
                  )}
                  {formatDueLabel(card.dueDate)}
                </span>
              )}
              {card.comments.length > 0 && (
                <span className="meta-chip" title={`${card.comments.length} comments`}>
                  <MessageCircle size={12} strokeWidth={2.3} aria-hidden="true" />
                  {card.comments.length}
                </span>
              )}
            </div>
            <AvatarStack ids={card.assigneeIds} max={3} size={24} />
          </div>
        )}
      </div>
    </article>
  )
}

export const CARD_FILTER_ENTER_MS = 300
export const CARD_FILTER_STAGGER_MS = 26
export const CARD_FILTER_MAX_ORDER = 5

interface SortableCardProps {
  card: Card
  isDone: boolean
  index: number
  onOpen: (cardId: string) => void
  leaving?: boolean
  filterLeaving?: boolean
  enterOrder?: number
}

export function SortableCard({
  card,
  isDone,
  index,
  onOpen,
  leaving = false,
  filterLeaving = false,
  enterOrder,
}: SortableCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: card.id, data: { type: 'card' }, disabled: filterLeaving })

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    ...(enterOrder !== undefined
      ? {
          '--card-in-duration': `${CARD_FILTER_ENTER_MS}ms`,
          '--card-in-delay': `${enterOrder * CARD_FILTER_STAGGER_MS}ms`,
        }
      : {}),
  } as CSSProperties

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-card-id={card.id}
      className={`card-slot${isDragging ? ' is-dragging' : ''}${isOver && !isDragging ? ' is-over' : ''}${leaving ? ' is-leaving' : ''}${filterLeaving ? ' is-filter-leaving' : ''}`}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isDragging && !leaving && !filterLeaving) onOpen(card.id)
      }}
    >
      <CardView card={card} isDone={isDone} index={index} onOpen={onOpen} />
    </div>
  )
}
