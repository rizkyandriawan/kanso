import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import { flushSync } from 'react-dom'
import type {
  BoardState,
  Card,
  Column,
  EditorState,
  ToastAction,
  ToastItem,
} from './types'
import { createQuickCard, createSeedBoard } from './data/seed'
import {
  countCardsByLabel,
  findColumnOfCard,
  getBoardStats,
  matchesFilters,
  moveCardToColumn,
} from './lib/board'
import { makeId } from './lib/id'
import {
  loadBoard,
  loadSound,
  loadTheme,
  saveBoard,
  saveSound,
  saveTheme,
  type Theme,
} from './lib/storage'
import { playSound, setSoundEnabled } from './lib/sound'
import { Board } from './components/Board'
import { CardDrawer } from './components/CardDrawer'
import { Confetti, type Burst } from './components/Confetti'
import { FilterBar } from './components/FilterBar'
import { Hero } from './components/Hero'
import { Toasts } from './components/Toasts'
import { TopBar } from './components/TopBar'

interface ViewTransition {
  ready: Promise<void>
  finished: Promise<void>
}

type DocumentWithTransitions = Document & {
  startViewTransition?: (callback: () => void) => ViewTransition
}

const DRAWER_EXIT_MS = 220
const TOAST_EXIT_MS = 180
const CARD_EXIT_MS = 160
const COLUMN_EXIT_MS = 180

function setLeavingFlag(
  update: (updater: (prev: Set<string>) => Set<string>) => void,
  id: string,
  leaving: boolean,
) {
  update((prev) => {
    if (prev.has(id) === leaving) return prev
    const next = new Set(prev)
    if (leaving) next.add(id)
    else next.delete(id)
    return next
  })
}

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => loadBoard())
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  const [soundOn, setSoundOn] = useState<boolean>(() => loadSound())
  const [query, setQuery] = useState('')
  const [activeLabels, setActiveLabels] = useState<string[]>([])
  const [editor, setEditor] = useState<EditorState>(null)
  const [editorClosing, setEditorClosing] = useState(false)
  const [leavingCards, setLeavingCards] = useState<Set<string>>(() => new Set())
  const [leavingColumns, setLeavingColumns] = useState<Set<string>>(() => new Set())
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [bursts, setBursts] = useState<Burst[]>([])
  const searchRef = useRef<HTMLInputElement>(null)
  const editorTimer = useRef<number | null>(null)
  const leavingToasts = useRef(new Set<string>())
  const toastRemovalTimers = useRef(new Map<string, number>())
  const cardRemovalTimers = useRef(new Map<string, number>())
  const columnRemovalTimers = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#11100e' : '#f3eee5')
  }, [theme])

  useEffect(() => {
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveBoard(board)
  }, [board])

  useEffect(() => {
    setSoundEnabled(soundOn)
    saveSound(soundOn)
  }, [soundOn])

  useEffect(() => {
    const toastTimers = toastRemovalTimers.current
    const cardTimers = cardRemovalTimers.current
    const columnTimers = columnRemovalTimers.current
    return () => {
      if (editorTimer.current !== null) window.clearTimeout(editorTimer.current)
      for (const timer of toastTimers.values()) window.clearTimeout(timer)
      for (const timer of cardTimers.values()) window.clearTimeout(timer)
      for (const timer of columnTimers.values()) window.clearTimeout(timer)
    }
  }, [])

  const dismissToast = useCallback((id: string) => {
    if (leavingToasts.current.has(id)) return
    leavingToasts.current.add(id)
    setToasts((prev) =>
      prev.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
    )
    const timer = window.setTimeout(() => {
      toastRemovalTimers.current.delete(id)
      leavingToasts.current.delete(id)
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
    }, TOAST_EXIT_MS)
    toastRemovalTimers.current.set(id, timer)
  }, [])

  const showToast = useCallback(
    (
      message: string,
      options?: {
        description?: string
        tone?: ToastItem['tone']
        action?: ToastAction
        duration?: number
      },
    ) => {
      const id = makeId('toast')
      const duration = options?.duration ?? 3400
      const toast: ToastItem = {
        id,
        message,
        description: options?.description,
        tone: options?.tone ?? 'default',
        action: options?.action,
        duration,
      }
      setToasts((prev) => [...prev.slice(-2), toast])
      window.setTimeout(() => dismissToast(id), duration)
    },
    [dismissToast],
  )

  const handleToastAction = (toast: ToastItem) => {
    dismissToast(toast.id)
    toast.action?.onClick()
  }

  const triggerBurst = useCallback((x: number, y: number) => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const id = makeId('burst')
    setBursts((prev) => [...prev.slice(-3), { id, x, y }])
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((burst) => burst.id !== id))
    }, 1150)
  }, [])

  const celebrate = useCallback(
    (x: number, y: number) => {
      playSound('celebrate')
      triggerBurst(x, y)
    },
    [triggerBurst],
  )

  const filterActive = query.trim().length > 0 || activeLabels.length > 0
  const filterKey = `${query}\u0000${activeLabels.join('|')}`
  const matches = useCallback(
    (card: Card) => matchesFilters(card, query, activeLabels),
    [query, activeLabels],
  )
  const stats = useMemo(() => getBoardStats(board), [board])
  const labelCounts = useMemo(() => countCardsByLabel(board.cards), [board.cards])
  const shownCards = useMemo(() => {
    if (!filterActive) return Object.keys(board.cards).length
    return Object.values(board.cards).reduce(
      (count, card) => count + (matches(card) ? 1 : 0),
      0,
    )
  }, [board.cards, filterActive, matches])

  const handleToggleTheme = (event?: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    playSound('toggle')
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const doc = document as DocumentWithTransitions
    const startTransition = doc.startViewTransition?.bind(document)
    if (!startTransition || reduce) {
      setTheme(next)
      return
    }
    const rect = event?.currentTarget.getBoundingClientRect()
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48
    const y = rect ? rect.top + rect.height / 2 : 42
    const transition = startTransition(() => {
      flushSync(() => setTheme(next))
    })
    transition.ready
      .then(() => {
        const radius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        )
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
          },
          {
            duration: 560,
            easing: 'cubic-bezier(0.22, 0.8, 0.25, 1)',
            pseudoElement: '::view-transition-new(root)',
          } as KeyframeAnimationOptions,
        )
      })
      .catch(() => {
        // If the reveal animation is skipped, the theme has still been applied.
      })
  }

  const handleToggleSound = () => {
    const next = !soundOn
    setSoundEnabled(next)
    setSoundOn(next)
    if (next) playSound('toggle')
  }

  const openEditor = useCallback((next: EditorState) => {
    if (editorTimer.current !== null) {
      window.clearTimeout(editorTimer.current)
      editorTimer.current = null
    }
    setEditorClosing(false)
    setEditor(next)
  }, [])

  const dismissEditor = useCallback(() => {
    if (editorTimer.current !== null) return false
    setEditorClosing(true)
    editorTimer.current = window.setTimeout(() => {
      editorTimer.current = null
      setEditor(null)
      setEditorClosing(false)
    }, DRAWER_EXIT_MS)
    return true
  }, [])

  const openCard = useCallback(
    (cardId: string) => {
      playSound('open')
      openEditor({ mode: 'edit', cardId })
    },
    [openEditor],
  )

  const closeEditor = useCallback(() => {
    if (dismissEditor()) playSound('close')
  }, [dismissEditor])

  const handleNewTask = useCallback(() => {
    playSound('open')
    let columnId = board.columns.find((column) => column.id === 'backlog')?.id ?? board.columns[0]?.id
    if (!columnId) {
      columnId = makeId('col')
      const newColumn: Column = {
        id: columnId,
        title: 'Backlog',
        icon: 'inbox',
        accent: '#6C7BA3',
        cardIds: [],
      }
      setBoard((prev) => ({ ...prev, columns: [...prev.columns, newColumn] }))
    }
    openEditor({ mode: 'new', columnId })
  }, [board.columns, openEditor])

  const updateCard = useCallback((card: Card) => {
    setBoard((prev) =>
      prev.cards[card.id] ? { ...prev, cards: { ...prev.cards, [card.id]: card } } : prev,
    )
  }, [])

  const createTask = (card: Card, columnId: string) => {
    setBoard((prev) => {
      const target =
        prev.columns.find((column) => column.id === columnId) ?? prev.columns[0]
      if (!target) return prev
      return {
        ...prev,
        cards: { ...prev.cards, [card.id]: card },
        columns: prev.columns.map((column) =>
          column.id === target.id
            ? { ...column, cardIds: [card.id, ...column.cardIds] }
            : column,
        ),
      }
    })
    dismissEditor()
    playSound('add')
    showToast('Task created', {
      description: card.title,
      tone: 'success',
      duration: 4200,
      action: {
        label: 'Open',
        onClick: () => {
          playSound('open')
          openEditor({ mode: 'edit', cardId: card.id })
        },
      },
    })
  }

  const quickAddCard = useCallback(
    (columnId: string, title: string, labelId: string) => {
      const card = createQuickCard(title, labelId)
      setBoard((prev) => {
        if (!prev.columns.some((column) => column.id === columnId)) return prev
        return {
          ...prev,
          cards: { ...prev.cards, [card.id]: card },
          columns: prev.columns.map((column) =>
            column.id === columnId
              ? { ...column, cardIds: [...column.cardIds, card.id] }
              : column,
          ),
        }
      })
      playSound('add')
    },
    [],
  )

  const moveCardToLane = useCallback((cardId: string, columnId: string) => {
    setBoard((prev) => {
      const fromColumn = findColumnOfCard(prev.columns, cardId)
      const toColumn = prev.columns.find((column) => column.id === columnId)
      if (!fromColumn || !toColumn || fromColumn.id === toColumn.id) return prev
      return moveCardToColumn(prev, cardId, columnId, toColumn.cardIds.length)
    })
  }, [])

  const deleteCard = (cardId: string) => {
    const card = board.cards[cardId]
    const fromColumn = findColumnOfCard(board.columns, cardId)
    if (!card || !fromColumn) {
      dismissEditor()
      return
    }
    const columnId = fromColumn.id
    const fromIndex = fromColumn.cardIds.indexOf(cardId)

    setLeavingFlag(setLeavingCards, cardId, true)
    const timer = window.setTimeout(() => {
      cardRemovalTimers.current.delete(cardId)
      setLeavingFlag(setLeavingCards, cardId, false)
      setBoard((prev) => {
        if (!prev.cards[cardId]) return prev
        const cards = { ...prev.cards }
        delete cards[cardId]
        return {
          ...prev,
          cards,
          columns: prev.columns.map((column) =>
            column.id === columnId
              ? { ...column, cardIds: column.cardIds.filter((id) => id !== cardId) }
              : column,
          ),
        }
      })
    }, CARD_EXIT_MS)
    cardRemovalTimers.current.set(cardId, timer)

    dismissEditor()
    playSound('delete')
    showToast('Task deleted', {
      description: card.title || 'Untitled task',
      tone: 'danger',
      duration: 6000,
      action: {
        label: 'Undo',
        onClick: () => {
          const pending = cardRemovalTimers.current.get(cardId)
          if (pending !== undefined) {
            window.clearTimeout(pending)
            cardRemovalTimers.current.delete(cardId)
            setLeavingFlag(setLeavingCards, cardId, false)
          }
          setBoard((prev) => {
            if (prev.cards[cardId]) return prev
            const targetId = prev.columns.some((column) => column.id === columnId)
              ? columnId
              : prev.columns[0]?.id
            if (!targetId) return { ...prev, cards: { ...prev.cards, [cardId]: card } }
            return {
              ...prev,
              cards: { ...prev.cards, [cardId]: card },
              columns: prev.columns.map((column) => {
                if (column.id !== targetId) return column
                const cardIds = [...column.cardIds]
                const at = targetId === columnId ? Math.min(fromIndex, cardIds.length) : cardIds.length
                cardIds.splice(at, 0, cardId)
                return { ...column, cardIds }
              }),
            }
          })
          playSound('undo')
          showToast('Task restored', { description: card.title, tone: 'success' })
        },
      },
    })
  }

  const addColumn = (title: string, accent: string) => {
    const column: Column = {
      id: makeId('col'),
      title: title.trim(),
      icon: 'layers',
      accent,
      cardIds: [],
    }
    setBoard((prev) => ({ ...prev, columns: [...prev.columns, column] }))
    playSound('add')
    showToast('Section added', { description: column.title, tone: 'success' })
  }

  const renameColumn = (columnId: string, title: string) => {
    const next = title.trim()
    if (!next) return
    setBoard((prev) => ({
      ...prev,
      columns: prev.columns.map((column) =>
        column.id === columnId ? { ...column, title: next } : column,
      ),
    }))
    playSound('tap')
  }

  const deleteColumn = (columnId: string) => {
    const column = board.columns.find((item) => item.id === columnId)
    if (!column) return
    const index = board.columns.findIndex((item) => item.id === columnId)
    const removedCards: Record<string, Card> = {}
    for (const id of column.cardIds) {
      const card = board.cards[id]
      if (card) removedCards[id] = card
    }

    setLeavingFlag(setLeavingColumns, columnId, true)
    const timer = window.setTimeout(() => {
      columnRemovalTimers.current.delete(columnId)
      setLeavingFlag(setLeavingColumns, columnId, false)
      setBoard((prev) => {
        if (!prev.columns.some((item) => item.id === columnId)) return prev
        const cards = { ...prev.cards }
        for (const id of column.cardIds) delete cards[id]
        return {
          ...prev,
          cards,
          columns: prev.columns.filter((item) => item.id !== columnId),
        }
      })
    }, COLUMN_EXIT_MS)
    columnRemovalTimers.current.set(columnId, timer)

    if (editor?.mode === 'edit' && column.cardIds.includes(editor.cardId)) dismissEditor()
    playSound('delete')
    const count = column.cardIds.length
    showToast(`Section “${column.title}” deleted`, {
      description:
        count > 0 ? `${count} ${count === 1 ? 'task' : 'tasks'} removed with it` : 'Empty section removed',
      tone: 'danger',
      duration: 6500,
      action: {
        label: 'Undo',
        onClick: () => {
          const pending = columnRemovalTimers.current.get(columnId)
          if (pending !== undefined) {
            window.clearTimeout(pending)
            columnRemovalTimers.current.delete(columnId)
            setLeavingFlag(setLeavingColumns, columnId, false)
          }
          setBoard((prev) => {
            if (prev.columns.some((item) => item.id === columnId)) return prev
            const columns = [...prev.columns]
            columns.splice(Math.min(index, columns.length), 0, column)
            return { ...prev, cards: { ...prev.cards, ...removedCards }, columns }
          })
          playSound('undo')
          showToast('Section restored', { description: column.title, tone: 'success' })
        },
      },
    })
  }

  const resetDemo = () => {
    const previous = board
    for (const timer of cardRemovalTimers.current.values()) window.clearTimeout(timer)
    cardRemovalTimers.current.clear()
    for (const timer of columnRemovalTimers.current.values()) window.clearTimeout(timer)
    columnRemovalTimers.current.clear()
    setLeavingCards(new Set())
    setLeavingColumns(new Set())
    openEditor(null)
    setBoard(createSeedBoard())
    setQuery('')
    setActiveLabels([])
    playSound('drop')
    showToast('Demo board restored', {
      description: 'Fresh tasks, covers and checklists',
      tone: 'success',
      duration: 6000,
      action: {
        label: 'Undo',
        onClick: () => {
          setBoard(previous)
          playSound('undo')
        },
      },
    })
  }

  const handleShipped = useCallback(
    (cardId: string, x: number, y: number) => {
      playSound('celebrate')
      triggerBurst(x, y)
      const title = board.cards[cardId]?.title
      showToast('Shipped it!', {
        description: title ? `“${title}” is now in the done lane.` : 'Task moved to the done lane.',
        tone: 'success',
      })
    },
    [board.cards, showToast, triggerBurst],
  )

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (editor) return
      const target = event.target as HTMLElement | null
      const typing = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      )
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        return
      }
      if (typing || mod || event.altKey) return
      if (event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        playSound('tap')
        return
      }
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        handleNewTask()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [editor, handleNewTask])

  const editingCard = editor?.mode === 'edit' ? (board.cards[editor.cardId] ?? null) : null
  const showDrawer = Boolean(
    editor && (editorClosing || editor.mode === 'new' || editingCard),
  )

  return (
    <div className="app">
      <div className="app-bg" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <TopBar
        theme={theme}
        soundOn={soundOn}
        query={query}
        searchRef={searchRef}
        onQueryChange={setQuery}
        onToggleTheme={handleToggleTheme}
        onToggleSound={handleToggleSound}
      />

      <main className="main">
        <Hero title={board.title} stats={stats} onNewTask={handleNewTask} />

        <FilterBar
          labelCounts={labelCounts}
          totalCards={stats.totalCards}
          shownCards={shownCards}
          activeLabels={activeLabels}
          filterActive={filterActive}
          onToggleLabel={(labelId) =>
            setActiveLabels((prev) =>
              prev.includes(labelId)
                ? prev.filter((id) => id !== labelId)
                : [...prev, labelId],
            )
          }
          onClearLabels={() => setActiveLabels([])}
          onClearFilters={() => {
            setQuery('')
            setActiveLabels([])
          }}
          onResetDemo={resetDemo}
        />

        <Board
          board={board}
          setBoard={setBoard}
          matches={matches}
          filterActive={filterActive}
          filterKey={filterKey}
          leavingCardIds={leavingCards}
          leavingColumnIds={leavingColumns}
          onOpenCard={openCard}
          onQuickAdd={quickAddCard}
          onRenameColumn={renameColumn}
          onDeleteColumn={deleteColumn}
          onAddColumn={addColumn}
          onShipped={handleShipped}
        />

        <footer className="site-foot">
          <span className="foot-dot" aria-hidden="true" />
          Saved locally in this browser — nothing leaves your device. Press{' '}
          <kbd>N</kbd> for a new task or <kbd>/</kbd> to search.
        </footer>
      </main>

      {showDrawer && editor && (
        <CardDrawer
          key={editor.mode === 'edit' ? editor.cardId : `new-${editor.columnId}`}
          mode={editor.mode}
          card={editingCard}
          initialColumnId={
            editor.mode === 'edit'
              ? (findColumnOfCard(board.columns, editor.cardId)?.id ?? board.columns[0]?.id ?? '')
              : editor.columnId
          }
          columns={board.columns}
          onClose={closeEditor}
          onUpdate={updateCard}
          onCreate={createTask}
          onMove={moveCardToLane}
          onDelete={deleteCard}
          onCelebrate={celebrate}
          closing={editorClosing}
        />
      )}

      <Toasts toasts={toasts} onDismiss={dismissToast} onAction={handleToastAction} />
      <Confetti bursts={bursts} />
    </div>
  )
}
