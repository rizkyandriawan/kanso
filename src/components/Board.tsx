import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import type { BoardState, Card, CardPullUp, Column } from '../types'
import { findColumnOfCard, moveCardToColumn } from '../lib/board'
import { playSound } from '../lib/sound'
import { AddSection } from './AddSection'
import { CardView } from './Card'
import { Column as ColumnView, ColumnPreview } from './Column'

interface BoardProps {
  board: BoardState
  setBoard: Dispatch<SetStateAction<BoardState>>
  matches: (card: Card) => boolean
  filterActive: boolean
  filterKey: string
  leavingCardIds: Set<string>
  leavingColumnIds: Set<string>
  onOpenCard: (cardId: string) => void
  onQuickAdd: (columnId: string, title: string, labelId: string) => void
  onRenameColumn: (columnId: string, title: string) => void
  onDeleteColumn: (columnId: string) => void
  onAddColumn: (title: string, accent: string) => void
  onShipped: (cardId: string, x: number, y: number) => void
}

type ActiveDrag =
  | { type: 'card'; id: string; width: number }
  | { type: 'column'; id: string; width: number }

const collisionDetection: CollisionDetection = (args) => {
  const activeType = args.active.data.current?.type
  const columns = args.droppableContainers.filter(
    (container) => container.data.current?.type === 'column',
  )
  if (activeType === 'column') {
    return closestCenter({ ...args, droppableContainers: columns })
  }

  const cards = args.droppableContainers.filter(
    (container) => container.data.current?.type === 'card' && container.id !== args.active.id,
  )

  if (!args.pointerCoordinates) {
    return closestCenter({ ...args, droppableContainers: [...cards, ...columns] })
  }

  const overCard = pointerWithin({ ...args, droppableContainers: cards })
  if (overCard.length > 0) {
    return closestCenter({ ...args, droppableContainers: cards })
  }

  const overColumn = pointerWithin({ ...args, droppableContainers: columns })
  if (overColumn.length > 0) return overColumn

  // Pointer is in a gutter or outside the board: target the nearest lane only. Picking the
  // nearest card instead would oscillate between lanes whenever the card layout shifts.
  let nearestColumn: string | null = null
  let nearestDistance = Infinity
  for (const column of columns) {
    const rect = args.droppableRects.get(column.id)
    if (!rect) continue
    const dx =
      args.pointerCoordinates.x < rect.left
        ? rect.left - args.pointerCoordinates.x
        : args.pointerCoordinates.x > rect.right
          ? args.pointerCoordinates.x - rect.right
          : 0
    const dy =
      args.pointerCoordinates.y < rect.top
        ? rect.top - args.pointerCoordinates.y
        : args.pointerCoordinates.y > rect.bottom
          ? args.pointerCoordinates.y - rect.bottom
          : 0
    const distance = Math.hypot(dx, dy)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestColumn = String(column.id)
    }
  }
  return nearestColumn ? [{ id: nearestColumn }] : []
}

export function Board({
  board,
  setBoard,
  matches,
  filterActive,
  filterKey,
  leavingCardIds,
  leavingColumnIds,
  onOpenCard,
  onQuickAdd,
  onRenameColumn,
  onDeleteColumn,
  onAddColumn,
  onShipped,
}: BoardProps) {
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null)
  const [pullUps, setPullUps] = useState<Record<string, CardPullUp>>({})
  const dragSnapshot = useRef<BoardState | null>(null)
  const justDragged = useRef(false)
  const activeCardHeight = useRef(0)
  const pullUpNonce = useRef(0)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const releaseJustDragged = () => {
    window.setTimeout(() => {
      justDragged.current = false
    }, 170)
  }

  const handleOpenCard = (cardId: string) => {
    if (justDragged.current) return
    onOpenCard(cardId)
  }

  const handleDragStart = (event: DragStartEvent) => {
    const type = event.active.data.current?.type
    const id = String(event.active.id)
    dragSnapshot.current = board
    justDragged.current = true
    const slot =
      type === 'card'
        ? document.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)
        : null
    activeCardHeight.current = slot?.getBoundingClientRect().height ?? 0
    const width =
      event.active.rect.current.initial?.width ?? (type === 'column' ? 312 : 300)
    if (type === 'column') {
      setActiveDrag({ type: 'column', id, width })
    } else {
      setActiveDrag({ type: 'card', id, width })
    }
    playSound('pick')
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return
    if (active.data.current?.type !== 'card') return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return
    const overType = over.data.current?.type

    const fromColumn = findColumnOfCard(board.columns, activeId)
    const toColumn =
      overType === 'column'
        ? board.columns.find((column) => column.id === overId)
        : findColumnOfCard(board.columns, overId)
    if (fromColumn && toColumn && toColumn.id !== fromColumn.id) {
      const fromIndex = fromColumn.cardIds.indexOf(activeId)
      const belowIds = fromColumn.cardIds.slice(fromIndex + 1)
      const height = activeCardHeight.current
      if (belowIds.length > 0 && height > 0) {
        const nonce = ++pullUpNonce.current
        setPullUps((prev) => ({
          ...prev,
          [fromColumn.id]: { nonce, belowIds, height },
        }))
      }
    }

    setBoard((prev) => {
      const fromColumn = findColumnOfCard(prev.columns, activeId)
      if (!fromColumn) return prev
      const toColumn =
        overType === 'column'
          ? prev.columns.find((column) => column.id === overId)
          : findColumnOfCard(prev.columns, overId)
      if (!toColumn || toColumn.id === fromColumn.id) return prev
      const insertAt =
        overType === 'card'
          ? Math.max(0, toColumn.cardIds.indexOf(overId))
          : toColumn.cardIds.length
      return moveCardToColumn(prev, activeId, toColumn.id, insertAt)
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    const drag = activeDrag
    const snapshot = dragSnapshot.current
    dragSnapshot.current = null
    setActiveDrag(null)
    releaseJustDragged()

    if (!drag) return
    if (!over) {
      playSound('drop')
      if (snapshot) setBoard(snapshot)
      return
    }

    const activeId = String(active.id)
    const overId = String(over.id)
    const overType = over.data.current?.type

    if (drag.type === 'column') {
      if (overType === 'column' && activeId !== overId) {
        setBoard((prev) => {
          const oldIndex = prev.columns.findIndex((column) => column.id === activeId)
          const newIndex = prev.columns.findIndex((column) => column.id === overId)
          if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return prev
          return { ...prev, columns: arrayMove(prev.columns, oldIndex, newIndex) }
        })
      }
      playSound('drop')
      return
    }

    if (activeId === overId) {
      playSound('drop')
      return
    }

    let shippedInto: Column | undefined
    const originalColumn = snapshot ? findColumnOfCard(snapshot.columns, activeId) : undefined
    const targetColumn =
      overType === 'column'
        ? board.columns.find((column) => column.id === overId)
        : findColumnOfCard(board.columns, overId)
    if (targetColumn?.icon === 'check' && originalColumn?.icon !== 'check') {
      shippedInto = targetColumn
    }

    setBoard((prev) => {
      const activeColumn = findColumnOfCard(prev.columns, activeId)
      if (!activeColumn) return prev
      if (overType === 'column') {
        const overColumn = prev.columns.find((column) => column.id === overId)
        if (!overColumn || overColumn.id === activeColumn.id) return prev
        return moveCardToColumn(prev, activeId, overColumn.id, overColumn.cardIds.length)
      }
      const overColumn = findColumnOfCard(prev.columns, overId)
      if (!overColumn) return prev
      if (overColumn.id === activeColumn.id) {
        const oldIndex = activeColumn.cardIds.indexOf(activeId)
        const newIndex = activeColumn.cardIds.indexOf(overId)
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return prev
        return {
          ...prev,
          columns: prev.columns.map((column) =>
            column.id === activeColumn.id
              ? { ...column, cardIds: arrayMove(column.cardIds, oldIndex, newIndex) }
              : column,
          ),
        }
      }
      const insertAt = Math.max(0, overColumn.cardIds.indexOf(overId))
      return moveCardToColumn(prev, activeId, overColumn.id, insertAt)
    })

    if (shippedInto) {
      const rect = active.rect.current.translated ?? active.rect.current.initial
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
      const y = rect ? rect.top + Math.min(rect.height / 2, 120) : window.innerHeight / 2
      onShipped(activeId, x, y)
    } else {
      playSound('drop')
    }
  }

  const handleDragCancel = () => {
    const snapshot = dragSnapshot.current
    dragSnapshot.current = null
    setActiveDrag(null)
    releaseJustDragged()
    if (snapshot) setBoard(snapshot)
    playSound('close')
  }

  const activeCard = activeDrag?.type === 'card' ? board.cards[activeDrag.id] : null
  const activeColumn =
    activeDrag?.type === 'column'
      ? board.columns.find((column) => column.id === activeDrag.id)
      : null
  const activeCardColumn = activeCard ? findColumnOfCard(board.columns, activeCard.id) : undefined
  const previewCards = activeColumn
    ? activeColumn.cardIds
        .map((id) => board.cards[id])
        .filter((card): card is Card => Boolean(card) && matches(card))
    : []

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className={`board${activeDrag ? ' is-dragging' : ''}`}>
        <SortableContext
          items={board.columns.map((column) => column.id)}
          strategy={horizontalListSortingStrategy}
        >
          {board.columns.map((column) => {
            const cards = column.cardIds
              .map((id) => board.cards[id])
              .filter((card): card is Card => Boolean(card) && matches(card))
            return (
              <ColumnView
                key={column.id}
                column={column}
                cards={cards}
                totalCount={column.cardIds.length}
                filterActive={filterActive}
                filterKey={filterKey}
                leaving={leavingColumnIds.has(column.id)}
                leavingCardIds={leavingCardIds}
                pullUp={pullUps[column.id]}
                onOpenCard={handleOpenCard}
                onQuickAdd={onQuickAdd}
                onRename={onRenameColumn}
                onDelete={onDeleteColumn}
              />
            )
          })}
        </SortableContext>

        <AddSection onAdd={onAddColumn} />

        {board.columns.length === 0 && (
          <div className="board-empty">
            <h2>Your board is a blank canvas</h2>
            <p>Add a section to start shaping the launch.</p>
          </div>
        )}
      </div>

      <DragOverlay dropAnimation={{ duration: 230, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' }}>
        {activeDrag?.type === 'card' && activeCard ? (
          <div className="drag-card" style={{ width: activeDrag.width }}>
            <CardView card={activeCard} isDone={activeCardColumn?.icon === 'check'} overlay />
          </div>
        ) : activeDrag?.type === 'column' && activeColumn ? (
          <div className="drag-column" style={{ width: activeDrag.width }}>
            <ColumnPreview column={activeColumn} cards={previewCards} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
