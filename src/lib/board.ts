import type { BoardState, Card, Column } from '../types'
import { LABELS, LABEL_LIST, MEMBERS } from '../data/seed'

export function findColumnOfCard(columns: Column[], cardId: string): Column | undefined {
  return columns.find((column) => column.cardIds.includes(cardId))
}

export function matchesFilters(card: Card, query: string, activeLabels: string[]): boolean {
  if (activeLabels.length > 0 && !activeLabels.includes(card.labelId)) return false
  const trimmed = query.trim().toLowerCase()
  if (!trimmed) return true
  const haystack = [
    card.title,
    card.description,
    LABELS[card.labelId]?.name ?? '',
    ...card.assigneeIds.map((id) => MEMBERS[id]?.name ?? ''),
    ...card.checklist.map((item) => item.text),
  ]
    .join(' ')
    .toLowerCase()
  return trimmed.split(/\s+/).every((term) => haystack.includes(term))
}

export function countCardsByLabel(cards: Record<string, Card>): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const label of LABEL_LIST) counts[label.id] = 0
  for (const card of Object.values(cards)) {
    if (counts[card.labelId] !== undefined) counts[card.labelId] += 1
  }
  return counts
}

export interface BoardStats {
  totalCards: number
  shippedCards: number
  doneSubtasks: number
  totalSubtasks: number
  percent: number
}

export function getBoardStats(board: BoardState): BoardStats {
  const cards = Object.values(board.cards)
  let doneSubtasks = 0
  let totalSubtasks = 0
  for (const card of cards) {
    for (const item of card.checklist) {
      totalSubtasks += 1
      if (item.done) doneSubtasks += 1
    }
  }
  const shippedIds = new Set(
    board.columns.filter((column) => column.icon === 'check').flatMap((column) => column.cardIds),
  )
  const shippedCards = shippedIds.size
  const totalCards = cards.length
  const percent =
    totalSubtasks > 0
      ? Math.round((doneSubtasks / totalSubtasks) * 100)
      : totalCards > 0
        ? Math.round((shippedCards / totalCards) * 100)
        : 0
  return { totalCards, shippedCards, doneSubtasks, totalSubtasks, percent }
}

export function moveCardToColumn(
  board: BoardState,
  cardId: string,
  toColumnId: string,
  index: number,
): BoardState {
  const fromColumn = findColumnOfCard(board.columns, cardId)
  const toColumn = board.columns.find((column) => column.id === toColumnId)
  if (!fromColumn || !toColumn) return board
  const nextFrom = fromColumn.cardIds.filter((id) => id !== cardId)
  const nextTo = toColumn.cardIds.filter((id) => id !== cardId)
  const clamped = Math.max(0, Math.min(index, nextTo.length))
  nextTo.splice(clamped, 0, cardId)
  return {
    ...board,
    columns: board.columns.map((column) => {
      if (column.id === fromColumn.id && column.id === toColumn.id) {
        return { ...column, cardIds: nextTo }
      }
      if (column.id === fromColumn.id) return { ...column, cardIds: nextFrom }
      if (column.id === toColumn.id) return { ...column, cardIds: nextTo }
      return column
    }),
  }
}
