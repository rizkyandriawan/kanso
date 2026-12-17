import type { BoardState, Card, ChecklistItem, Column, Comment, CoverKey, Priority } from '../types'
import { LABELS, createSeedBoard } from '../data/seed'

export type Theme = 'light' | 'dark'

const BOARD_KEY = 'kanso.board.v1'
const THEME_KEY = 'kanso.theme.v1'
const SOUND_KEY = 'kanso.sound.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCoverKey(value: unknown): value is CoverKey {
  return value === 'brand-system' || value === 'launch-film' || value === 'landing-page'
}

function normalizeCard(raw: unknown): Card | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string') return null
  const checklist: ChecklistItem[] = Array.isArray(raw.checklist)
    ? raw.checklist.flatMap((item) =>
        isRecord(item) && typeof item.id === 'string' && typeof item.text === 'string'
          ? [{ id: item.id, text: item.text, done: Boolean(item.done) }]
          : [],
      )
    : []
  const comments: Comment[] = Array.isArray(raw.comments)
    ? raw.comments.flatMap((item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.authorId === 'string' &&
        typeof item.text === 'string' &&
        typeof item.createdAt === 'string'
          ? [{ id: item.id, authorId: item.authorId, text: item.text, createdAt: item.createdAt }]
          : [],
      )
    : []
  const priority: Priority =
    raw.priority === 'low' || raw.priority === 'high' ? raw.priority : 'medium'
  return {
    id: raw.id,
    title: raw.title,
    description: typeof raw.description === 'string' ? raw.description : '',
    labelId:
      typeof raw.labelId === 'string' && LABELS[raw.labelId] ? raw.labelId : 'product',
    priority,
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : null,
    assigneeIds: Array.isArray(raw.assigneeIds)
      ? raw.assigneeIds.filter((id): id is string => typeof id === 'string')
      : [],
    checklist,
    comments,
    cover: isCoverKey(raw.cover) ? raw.cover : null,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
  }
}

function normalizeBoard(raw: unknown): BoardState | null {
  if (!isRecord(raw) || typeof raw.title !== 'string') return null
  if (!Array.isArray(raw.columns) || !isRecord(raw.cards)) return null

  const cards: Record<string, Card> = {}
  for (const [id, value] of Object.entries(raw.cards)) {
    const card = normalizeCard(value)
    if (card && card.id === id) cards[id] = card
  }

  const columns: Column[] = []
  for (const value of raw.columns) {
    if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
      continue
    }
    const icon: Column['icon'] =
      value.icon === 'inbox' ||
      value.icon === 'loader' ||
      value.icon === 'eye' ||
      value.icon === 'check' ||
      value.icon === 'layers'
        ? value.icon
        : 'layers'
    columns.push({
      id: value.id,
      title: value.title,
      icon,
      accent: typeof value.accent === 'string' ? value.accent : '#6C7BA3',
      cardIds: Array.isArray(value.cardIds)
        ? value.cardIds.filter(
            (id): id is string => typeof id === 'string' && Boolean(cards[id]),
          )
        : [],
    })
  }

  return { title: raw.title, columns, cards }
}

export function loadBoard(): BoardState {
  try {
    const stored = window.localStorage.getItem(BOARD_KEY)
    if (!stored) return createSeedBoard()
    const parsed: unknown = JSON.parse(stored)
    return normalizeBoard(parsed) ?? createSeedBoard()
  } catch {
    return createSeedBoard()
  }
}

export function saveBoard(board: BoardState): void {
  try {
    window.localStorage.setItem(BOARD_KEY, JSON.stringify(board))
  } catch {
    // Storage can be unavailable (private mode, quota). The demo keeps working in memory.
  }
}

export function loadTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    // ignore
  }
}

export function loadSound(): boolean {
  try {
    const stored = window.localStorage.getItem(SOUND_KEY)
    if (stored === 'off') return false
  } catch {
    // ignore
  }
  return true
}

export function saveSound(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off')
  } catch {
    // ignore
  }
}
