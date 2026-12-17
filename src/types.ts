export type Priority = 'low' | 'medium' | 'high'
export type ColumnIcon = 'inbox' | 'loader' | 'eye' | 'check' | 'layers'
export type CoverKey = 'brand-system' | 'launch-film' | 'landing-page'

export interface Member {
  id: string
  name: string
  initials: string
  from: string
  to: string
  role: string
}

export interface LabelDef {
  id: string
  name: string
  color: string
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface Comment {
  id: string
  authorId: string
  text: string
  createdAt: string
}

export interface Card {
  id: string
  title: string
  description: string
  labelId: string
  priority: Priority
  dueDate: string | null
  assigneeIds: string[]
  checklist: ChecklistItem[]
  comments: Comment[]
  cover: CoverKey | null
  createdAt: string
}

export interface Column {
  id: string
  title: string
  icon: ColumnIcon
  accent: string
  cardIds: string[]
}

export interface BoardState {
  title: string
  columns: Column[]
  cards: Record<string, Card>
}

export type EditorState =
  | { mode: 'edit'; cardId: string }
  | { mode: 'new'; columnId: string }
  | null

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: string
  message: string
  description?: string
  tone?: 'default' | 'success' | 'danger'
  action?: ToastAction
  duration?: number
  leaving?: boolean
}

export interface CardPullUp {
  nonce: number
  belowIds: string[]
  height: number
}
