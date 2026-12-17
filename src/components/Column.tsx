import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  CircleCheckBig,
  Ellipsis,
  Eye,
  GripVertical,
  Inbox,
  Layers,
  LoaderCircle,
  PencilLine,
  Plus,
  SearchX,
  Sparkles,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import type { Card, CardPullUp, Column, ColumnIcon } from '../types'
import { LABEL_LIST } from '../data/seed'
import { useClickOutside } from '../hooks/useClickOutside'
import { usePresence } from '../hooks/usePresence'
import { playSound } from '../lib/sound'
import { CardView, SortableCard, CARD_FILTER_ENTER_MS, CARD_FILTER_MAX_ORDER, CARD_FILTER_STAGGER_MS } from './Card'

const COLUMN_ICONS: Record<ColumnIcon, LucideIcon> = {
  inbox: Inbox,
  loader: LoaderCircle,
  eye: Eye,
  check: CircleCheckBig,
  layers: Layers,
}

const FILTER_EXIT_MS = 180

interface FilterMotionEvent {
  entering: string[]
  leaving: string[]
}

interface FilterView {
  filterKey: string
  matchKey: string
  matchIds: string[]
  knownCards: Record<string, Card>
  leaving: Record<string, Card>
  enterOrders: Record<string, number>
  motionEvent: FilterMotionEvent | null
}

interface ColumnProps {
  column: Column
  cards: Card[]
  totalCount: number
  filterActive: boolean
  filterKey: string
  leaving: boolean
  leavingCardIds: Set<string>
  pullUp?: CardPullUp
  onOpenCard: (cardId: string) => void
  onQuickAdd: (columnId: string, title: string, labelId: string) => void
  onRename: (columnId: string, title: string) => void
  onDelete: (columnId: string) => void
}

function resizeComposer(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 132)}px`
}

export function Column({
  column,
  cards,
  totalCount,
  filterActive,
  filterKey,
  leaving,
  leavingCardIds,
  pullUp,
  onOpenCard,
  onQuickAdd,
  onRename,
  onDelete,
}: ColumnProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: column.id, data: { type: 'column' } })

  const [menuOpen, setMenuOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(column.title)
  const [composerOpen, setComposerOpen] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftLabelId, setDraftLabelId] = useState('product')
  const menuRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const composerWrapRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const lastPullUpNonce = useRef(0)
  const filterAnimsRef = useRef(new Map<string, Animation>())
  const filterTimersRef = useRef(new Map<string, number>())
  const handledFilterEventRef = useRef<FilterMotionEvent | null>(null)

  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen)
  const { mounted: menuMounted, closing: menuClosing } = usePresence(menuOpen, 120)
  const { mounted: composerMounted, closing: composerClosing } = usePresence(composerOpen, 160)

  const initialMatchIds = cards.map((card) => card.id)
  const matchKey = initialMatchIds.join('\u0000')
  const [filterView, setFilterView] = useState<FilterView>(() => ({
    filterKey,
    matchKey,
    matchIds: initialMatchIds,
    knownCards: Object.fromEntries(cards.map((card) => [card.id, card])),
    leaving: {},
    enterOrders: {},
    motionEvent: null,
  }))

  let view = filterView
  if (view.filterKey !== filterKey) {
    const prevMatchIds = view.matchIds
    const nextMatchIds = cards.map((card) => card.id)
    const nextMatchSet = new Set(nextMatchIds)
    const prevMatchSet = new Set(prevMatchIds)
    const columnIds = new Set(column.cardIds)
    const knownCards = { ...view.knownCards }
    for (const card of cards) knownCards[card.id] = card

    const newLeaving: Record<string, Card> = {}
    for (const [id, snapshot] of Object.entries(view.leaving)) {
      if (!nextMatchSet.has(id) && columnIds.has(id)) {
        newLeaving[id] = knownCards[id] ?? snapshot
      }
    }

    const entering: string[] = []
    for (const id of nextMatchIds) {
      if (!prevMatchSet.has(id)) entering.push(id)
    }
    const leaving: string[] = []
    for (const id of prevMatchIds) {
      if (nextMatchSet.has(id) || !columnIds.has(id)) continue
      const card = knownCards[id]
      if (!card) continue
      if (!(id in view.leaving)) leaving.push(id)
      newLeaving[id] = card
    }
    for (const id of entering) {
      if (id in newLeaving) {
        delete newLeaving[id]
        const leavingIndex = leaving.indexOf(id)
        if (leavingIndex >= 0) leaving.splice(leavingIndex, 1)
      }
    }

    const enterOrders: Record<string, number> = {}
    nextMatchIds.forEach((id, index) => {
      if (!prevMatchSet.has(id)) {
        enterOrders[id] = id in view.leaving ? 0 : Math.min(index, CARD_FILTER_MAX_ORDER)
      } else if (view.enterOrders[id] !== undefined) {
        enterOrders[id] = view.enterOrders[id]
      }
    })

    const motionEvent =
      entering.length > 0 || leaving.length > 0 ? { entering, leaving } : null
    view = {
      filterKey,
      matchKey,
      matchIds: nextMatchIds,
      knownCards,
      leaving: newLeaving,
      enterOrders,
      motionEvent,
    }
    setFilterView(view)
  } else if (view.matchKey !== matchKey) {
    const nextMatchIds = cards.map((card) => card.id)
    const nextMatchSet = new Set(nextMatchIds)
    const knownCards = { ...view.knownCards }
    for (const card of cards) knownCards[card.id] = card
    const leaving: Record<string, Card> = {}
    for (const [id, snapshot] of Object.entries(view.leaving)) {
      if (!column.cardIds.includes(id)) continue
      leaving[id] = nextMatchSet.has(id) ? snapshot : knownCards[id] ?? snapshot
    }
    const enterOrders: Record<string, number> = {}
    for (const id of nextMatchIds) {
      if (view.enterOrders[id] !== undefined) enterOrders[id] = view.enterOrders[id]
    }
    view = {
      filterKey,
      matchKey,
      matchIds: nextMatchIds,
      knownCards,
      leaving,
      enterOrders,
      motionEvent: null,
    }
    setFilterView(view)
  }

  useLayoutEffect(() => {
    const timers = filterTimersRef.current
    for (const [id, timer] of timers) {
      if (!(id in view.leaving)) {
        window.clearTimeout(timer)
        timers.delete(id)
      }
    }

    const motionEvent = view.motionEvent
    if (!motionEvent || handledFilterEventRef.current === motionEvent) return
    handledFilterEventRef.current = motionEvent

    const container = cardsRef.current
    if (!container) return
    const reduce = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const gap = Number.parseFloat(getComputedStyle(container).rowGap) || 0
    const anims = filterAnimsRef.current
    const slotFor = (id: string) =>
      Array.from(
        container.querySelectorAll<HTMLElement>(':scope > .card-slot'),
      ).find((slot) => slot.dataset.cardId === id)

    for (const id of motionEvent.entering) {
      const pendingTimer = timers.get(id)
      if (pendingTimer !== undefined) {
        window.clearTimeout(pendingTimer)
        timers.delete(id)
      }
      const slot = slotFor(id)
      const existing = anims.get(id)
      if (!slot) {
        existing?.cancel()
        anims.delete(id)
        continue
      }
      if (reduce) {
        existing?.cancel()
        anims.delete(id)
        slot.style.overflow = ''
        continue
      }
      let startHeight = 0
      let startMargin = -gap
      if (existing) {
        startHeight = slot.getBoundingClientRect().height
        const margin = Number.parseFloat(getComputedStyle(slot).marginBottom)
        startMargin = Number.isFinite(margin) ? margin : 0
        existing.cancel()
        anims.delete(id)
      }
      const targetHeight = slot.getBoundingClientRect().height
      if (targetHeight <= 0) continue
      const order = view.enterOrders[id] ?? 0
      const delay = existing ? 0 : order * CARD_FILTER_STAGGER_MS
      slot.style.overflow = 'hidden'
      const anim = slot.animate(
        [
          { height: `${Math.max(0, startHeight)}px`, marginBottom: `${startMargin}px` },
          { height: `${targetHeight}px`, marginBottom: '0px' },
        ],
        {
          duration: CARD_FILTER_ENTER_MS,
          delay,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          fill: 'both',
        },
      )
      anims.set(id, anim)
      anim.finished
        .then(() => {
          if (anims.get(id) !== anim) return
          anims.delete(id)
          anim.cancel()
          slot.style.overflow = ''
        })
        .catch(() => {})
    }

    for (const id of motionEvent.leaving) {
      const slot = slotFor(id)
      const existing = anims.get(id)
      if (slot && !reduce) {
        const startHeight = slot.getBoundingClientRect().height
        const margin = Number.parseFloat(getComputedStyle(slot).marginBottom)
        const startMargin = Number.isFinite(margin) ? margin : 0
        existing?.cancel()
        anims.delete(id)
        slot.style.overflow = 'hidden'
        const anim = slot.animate(
          [
            { height: `${startHeight}px`, marginBottom: `${startMargin}px` },
            { height: '0px', marginBottom: `${-gap}px` },
          ],
          {
            duration: FILTER_EXIT_MS,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            fill: 'forwards',
          },
        )
        anims.set(id, anim)
      } else {
        existing?.cancel()
        anims.delete(id)
        if (slot) slot.style.overflow = ''
      }

      const oldTimer = timers.get(id)
      if (oldTimer !== undefined) window.clearTimeout(oldTimer)
      const timer = window.setTimeout(
        () => {
          timers.delete(id)
          const anim = anims.get(id)
          if (anim) {
            anim.cancel()
            anims.delete(id)
          }
          const stale = slotFor(id)
          if (stale) stale.style.overflow = ''
          setFilterView((prev) => {
            if (!(id in prev.leaving)) return prev
            const leaving = { ...prev.leaving }
            delete leaving[id]
            const enterOrders = { ...prev.enterOrders }
            delete enterOrders[id]
            return { ...prev, leaving, enterOrders, motionEvent: null }
          })
        },
        reduce ? 0 : FILTER_EXIT_MS + 30,
      )
      timers.set(id, timer)
    }
  }, [view])

  useEffect(
    () => () => {
      for (const timer of filterTimersRef.current.values()) window.clearTimeout(timer)
      filterTimersRef.current.clear()
      for (const anim of filterAnimsRef.current.values()) anim.cancel()
      filterAnimsRef.current.clear()
    },
    [],
  )

  useLayoutEffect(() => {
    if (!pullUp || pullUp.nonce === lastPullUpNonce.current) return
    lastPullUpNonce.current = pullUp.nonce
    const container = cardsRef.current
    if (!container) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const gap = Number.parseFloat(getComputedStyle(container).rowGap) || 0
    const distance = pullUp.height + gap
    if (distance <= 0) return
    const below = new Set(pullUp.belowIds)
    for (const slot of container.querySelectorAll<HTMLElement>(':scope > .card-slot')) {
      if (!below.has(slot.dataset.cardId ?? '')) continue
      slot.animate(
        [
          {
            transform: `translateY(${distance}px)`,
            offset: 0,
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
          },
          { transform: 'translateY(-3px)', offset: 0.72, easing: 'ease-in-out' },
          { transform: 'translateY(0px)', offset: 1 },
        ],
        { duration: 380 },
      )
    }
  }, [pullUp])

  useEffect(() => {
    if (!composerOpen) return
    const timer = window.setTimeout(() => {
      composerRef.current?.focus()
      composerWrapRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 50)
    return () => window.clearTimeout(timer)
  }, [composerOpen])

  const Icon = COLUMN_ICONS[column.icon] ?? Layers
  const isDone = column.icon === 'check'
  const style = {
    '--col-color': column.accent,
    transform: CSS.Translate.toString(transform),
    transition,
  } as CSSProperties

  const openComposer = () => {
    playSound('tap')
    if (!composerOpen) {
      setDraftTitle('')
      if (composerRef.current) composerRef.current.style.height = ''
    }
    setComposerOpen(true)
    setRenaming(false)
    setMenuOpen(false)
  }

  const closeComposer = () => {
    setComposerOpen(false)
  }

  const submitQuickAdd = () => {
    const title = draftTitle.trim()
    if (!title) {
      composerRef.current?.focus()
      return
    }
    onQuickAdd(column.id, title, draftLabelId)
    setDraftTitle('')
    if (composerRef.current) {
      composerRef.current.style.height = ''
      composerRef.current.focus()
    }
  }

  const commitRename = () => {
    const next = renameValue.trim()
    setRenaming(false)
    if (next && next !== column.title) onRename(column.id, next)
    else setRenameValue(column.title)
  }

  const handleComposerKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitQuickAdd()
    } else if (event.key === 'Escape') {
      event.stopPropagation()
      closeComposer()
    }
  }

  const handleRenameKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      setRenameValue(column.title)
      setRenaming(false)
    }
  }

  const handleRenameSubmit = (event: FormEvent) => {
    event.preventDefault()
    commitRename()
  }

  const currentCards = new Map(cards.map((card) => [card.id, card]))
  const displayedCards: Card[] = []
  for (const id of column.cardIds) {
    const card = currentCards.get(id) ?? view.leaving[id]
    if (card) displayedCards.push(card)
  }

  return (
    <section
      ref={setNodeRef}
      style={style}
      className={`column${isDragging ? ' is-dragging' : ''}${isOver ? ' is-over' : ''}${leaving ? ' is-leaving' : ''}`}
      aria-labelledby={`col-title-${column.id}`}
    >
      <header className="col-head">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="col-grip"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder the ${column.title} lane`}
          title="Drag to reorder lane"
        >
          <GripVertical size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="col-icon" aria-hidden="true">
          <Icon size={16} strokeWidth={2.3} />
        </span>
        {renaming ? (
          <form className="col-rename" onSubmit={handleRenameSubmit}>
            <input
              autoFocus
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKey}
              aria-label="Section name"
              maxLength={28}
            />
          </form>
        ) : (
          <h2 className="col-title" id={`col-title-${column.id}`} title={column.title}>
            {column.title}
          </h2>
        )}
        <span className="col-count" aria-label={`${totalCount} tasks in ${column.title}`}>
          {filterActive ? `${cards.length}/${totalCount}` : totalCount}
        </span>
        <div className="col-actions">
          <button
            type="button"
            className={`col-action${composerOpen ? ' is-active' : ''}`}
            onClick={openComposer}
            aria-label={`Add task to ${column.title}`}
            title="Add task"
          >
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <div className="menu-wrap" ref={menuRef}>
            <button
              type="button"
              className={`col-action${menuOpen ? ' is-active' : ''}`}
              onClick={() => {
                playSound('tap')
                setMenuOpen((open) => !open)
              }}
              aria-label={`${column.title} options`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title="Lane options"
            >
              <Ellipsis size={17} strokeWidth={2.2} aria-hidden="true" />
            </button>
            {menuMounted && (
              <div
                className={`popover-menu align-right${menuClosing ? ' is-closing' : ''}`}
                role="menu"
              >
                <button
                  type="button"
                  className="menu-item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setRenameValue(column.title)
                    setRenaming(true)
                    playSound('tap')
                  }}
                >
                  <PencilLine size={15} strokeWidth={2.2} aria-hidden="true" />
                  Rename section
                </button>
                <button
                  type="button"
                  className="menu-item is-danger"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onDelete(column.id)
                  }}
                >
                  <Trash2 size={15} strokeWidth={2.2} aria-hidden="true" />
                  Delete section
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <SortableContext
        items={displayedCards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="col-cards" ref={cardsRef}>
          {displayedCards.map((card, index) => (
            <SortableCard
              key={card.id}
              card={card}
              isDone={isDone}
              index={index}
              onOpen={onOpenCard}
              leaving={leavingCardIds.has(card.id)}
              filterLeaving={card.id in view.leaving}
              enterOrder={view.enterOrders[card.id]}
            />
          ))}

          {displayedCards.length === 0 && !composerOpen && !composerMounted && (
            <div className="col-empty">
              {filterActive && totalCount > 0 ? (
                <>
                  <SearchX size={20} strokeWidth={2} aria-hidden="true" />
                  <p>No matches in this lane</p>
                  <span>Try clearing a filter.</span>
                </>
              ) : isDone ? (
                <>
                  <Sparkles size={20} strokeWidth={2} aria-hidden="true" />
                  <p>Nothing shipped yet</p>
                  <span>Drop a finished task here to celebrate.</span>
                </>
              ) : (
                <>
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  <p>This lane is clear</p>
                  <span>Drop a task here or add a new one.</span>
                </>
              )}
            </div>
          )}

          {composerMounted && (
            <div
              className={`composer${composerClosing ? ' is-closing' : ''}`}
              ref={composerWrapRef}
            >
              <textarea
                ref={composerRef}
                className="composer-input"
                rows={2}
                placeholder="What needs to get done?"
                value={draftTitle}
                onChange={(event) => {
                  setDraftTitle(event.target.value)
                  resizeComposer(event.currentTarget)
                }}
                onKeyDown={handleComposerKey}
                aria-label={`Task title for ${column.title}`}
                maxLength={140}
              />
              <div className="composer-row">
                <div className="composer-labels" role="group" aria-label="Choose a label">
                  {LABEL_LIST.map((label) => (
                    <button
                      key={label.id}
                      type="button"
                      className={`label-dot-btn${draftLabelId === label.id ? ' is-active' : ''}`}
                      style={{ '--dot-color': label.color } as CSSProperties}
                      onClick={() => {
                        setDraftLabelId(label.id)
                        playSound('tap')
                      }}
                      aria-label={label.name}
                      aria-pressed={draftLabelId === label.id}
                      title={label.name}
                    >
                      <span />
                    </button>
                  ))}
                </div>
                <span className="composer-hint">↵ to add</span>
              </div>
              <div className="composer-actions">
                <button type="button" className="btn-ghost btn-sm" onClick={closeComposer}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={submitQuickAdd}
                  disabled={!draftTitle.trim()}
                >
                  Add task
                </button>
              </div>
            </div>
          )}
        </div>
      </SortableContext>

      <footer className="col-foot">
        <button type="button" className="col-add-btn" onClick={openComposer}>
          <span className="col-add-icon" aria-hidden="true">
            <Plus size={15} strokeWidth={2.5} />
          </span>
          Add a task
        </button>
      </footer>
    </section>
  )
}

interface ColumnPreviewProps {
  column: Column
  cards: Card[]
}

export function ColumnPreview({ column, cards }: ColumnPreviewProps) {
  const Icon = COLUMN_ICONS[column.icon] ?? Layers
  const isDone = column.icon === 'check'
  return (
    <section
      className="column column-preview"
      style={{ '--col-color': column.accent } as CSSProperties}
      aria-hidden="true"
    >
      <header className="col-head">
        <span className="col-grip is-static">
          <GripVertical size={16} strokeWidth={2.2} />
        </span>
        <span className="col-icon">
          <Icon size={16} strokeWidth={2.3} />
        </span>
        <h2 className="col-title">{column.title}</h2>
        <span className="col-count">{column.cardIds.length}</span>
      </header>
      <div className="col-cards">
        {cards.map((card) => (
          <CardView key={card.id} card={card} isDone={isDone} overlay />
        ))}
      </div>
      <footer className="col-foot">
        <div className="col-add-btn is-static">
          <span className="col-add-icon">
            <Plus size={15} strokeWidth={2.5} />
          </span>
          Add a task
        </div>
      </footer>
    </section>
  )
}
