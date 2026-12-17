import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ListChecks,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import type { Card, Column, Priority } from '../types'
import { COVERS } from '../data/covers'
import {
  CURRENT_USER_ID,
  LABELS,
  LABEL_LIST,
  MEMBERS,
  PRIORITIES,
  PRIORITY_META,
  TEAM_MEMBERS,
  createBlankCard,
} from '../data/seed'
import { formatShortDate, relativeTime } from '../lib/date'
import { makeId } from '../lib/id'
import { playSound } from '../lib/sound'
import { Avatar } from './Avatar'

interface CardDrawerProps {
  mode: 'edit' | 'new'
  card: Card | null
  initialColumnId: string
  columns: Column[]
  onClose: () => void
  onUpdate: (card: Card) => void
  onCreate: (card: Card, columnId: string) => void
  onMove: (cardId: string, columnId: string) => void
  onDelete: (cardId: string) => void
  onCelebrate: (x: number, y: number) => void
  closing?: boolean
}

function autoGrow(el: HTMLTextAreaElement | null, minHeight = 0) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`
}

function cloneCard(card: Card): Card {
  return {
    ...card,
    assigneeIds: [...card.assigneeIds],
    checklist: card.checklist.map((item) => ({ ...item })),
    comments: [...card.comments],
  }
}

export function CardDrawer({
  mode,
  card,
  initialColumnId,
  columns,
  onClose,
  onUpdate,
  onCreate,
  onMove,
  onDelete,
  onCelebrate,
  closing = false,
}: CardDrawerProps) {
  const isNew = mode === 'new'
  const [draft, setDraft] = useState<Card>(() => (card ? cloneCard(card) : createBlankCard()))
  const [laneId, setLaneId] = useState(() =>
    columns.some((column) => column.id === initialColumnId)
      ? initialColumnId
      : (columns[0]?.id ?? ''),
  )
  const [newStep, setNewStep] = useState('')
  const [commentText, setCommentText] = useState('')
  const titleRef = useRef<HTMLTextAreaElement>(null)
  const descRef = useRef<HTMLTextAreaElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  const commit = (next: Card) => {
    setDraft(next)
    if (!isNew) onUpdate(next)
  }

  const patch = (partial: Partial<Card>) => {
    commit({ ...draft, ...partial })
  }

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    const previousPaddingRight = document.body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`
    autoGrow(titleRef.current)
    autoGrow(descRef.current, 88)

    let timer = 0
    if (isNew) {
      timer = window.setTimeout(() => {
        titleRef.current?.focus()
        autoGrow(titleRef.current)
      }, 240)
    } else {
      panelRef.current?.focus({ preventScroll: true })
    }

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPaddingRight
      previousFocus?.focus?.({ preventScroll: true })
    }
  }, [isNew])

  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  const label = LABELS[draft.labelId] ?? LABELS.product
  const cover = draft.cover ? COVERS[draft.cover] : null
  const lane = columns.find((column) => column.id === laneId) ?? columns[0]
  const doneCount = draft.checklist.filter((item) => item.done).length
  const totalCount = draft.checklist.length
  const checkPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0
  const allDone = totalCount > 0 && doneCount === totalCount

  const submitNew = () => {
    const title = draft.title.trim()
    if (!title) {
      titleRef.current?.focus()
      return
    }
    if (!laneId) return
    onCreate({ ...draft, title }, laneId)
  }

  const handleLaneChange = (nextLaneId: string) => {
    setLaneId(nextLaneId)
    if (!isNew) onMove(draft.id, nextLaneId)
    playSound('tap')
  }

  const toggleAssignee = (memberId: string) => {
    const has = draft.assigneeIds.includes(memberId)
    const assigneeIds = has
      ? draft.assigneeIds.filter((id) => id !== memberId)
      : [...draft.assigneeIds, memberId]
    commit({ ...draft, assigneeIds })
    playSound('tap')
  }

  const toggleCheck = (itemId: string, event: MouseEvent<HTMLButtonElement>) => {
    const nextChecklist = draft.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item,
    )
    const wasAllDone = totalCount > 0 && draft.checklist.every((item) => item.done)
    const nowAllDone = nextChecklist.length > 0 && nextChecklist.every((item) => item.done)
    const toggled = nextChecklist.find((item) => item.id === itemId)
    commit({ ...draft, checklist: nextChecklist })

    if (toggled?.done) {
      if (nowAllDone && !wasAllDone) {
        const rect = event.currentTarget.getBoundingClientRect()
        onCelebrate(rect.left + rect.width / 2, rect.top + rect.height / 2)
      } else {
        playSound('check')
      }
    } else {
      playSound('uncheck')
    }
  }

  const addCheck = (event: FormEvent) => {
    event.preventDefault()
    const text = newStep.trim()
    if (!text) return
    commit({
      ...draft,
      checklist: [...draft.checklist, { id: makeId('chk'), text, done: false }],
    })
    setNewStep('')
    playSound('tap')
  }

  const removeCheck = (itemId: string) => {
    commit({ ...draft, checklist: draft.checklist.filter((item) => item.id !== itemId) })
    playSound('tap')
  }

  const addComment = (event: FormEvent) => {
    event.preventDefault()
    const text = commentText.trim()
    if (!text) return
    commit({
      ...draft,
      comments: [
        ...draft.comments,
        {
          id: makeId('cmt'),
          authorId: CURRENT_USER_ID,
          text,
          createdAt: new Date().toISOString(),
        },
      ],
    })
    setCommentText('')
    playSound('tap')
  }

  const handleTitleKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      descRef.current?.focus()
    }
  }

  const handlePanelKey = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && isNew) {
      event.preventDefault()
      submitNew()
    }
  }

  return (
    <div className={`drawer-layer${closing ? ' is-closing' : ''}`}>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? 'New task' : `Task: ${draft.title || 'Untitled task'}`}
        tabIndex={-1}
        onKeyDown={handlePanelKey}
      >
        <button type="button" className="drawer-close" onClick={onClose} aria-label="Close task" title="Close (Esc)">
          <X size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>

        <div className="drawer-scroll">
          {cover ? (
            <div className="drawer-cover">
              <img src={cover.src} alt={cover.alt} draggable={false} />
              <span className="drawer-cover-shade" aria-hidden="true" />
              <span className="drawer-cover-tag">
                <span className="cover-tag-dot" aria-hidden="true" />
                {label.name}
              </span>
            </div>
          ) : (
            <div
              className="drawer-wash"
              style={{ '--wash-color': label.color } as CSSProperties}
              aria-hidden="true"
            />
          )}

          <div className={`drawer-body${cover ? ' after-cover' : ''}`}>
            <div className="drawer-crumb">
              {isNew ? (
                <span className="new-pill">
                  <Sparkles size={12} strokeWidth={2.4} aria-hidden="true" />
                  New task
                </span>
              ) : (
                <>
                  <span className="crumb-lane">
                    <span
                      className="crumb-dot"
                      style={{ background: lane?.accent ?? 'var(--ink-faint)' }}
                      aria-hidden="true"
                    />
                    {lane?.title ?? 'No lane'}
                  </span>
                  <span className="crumb-sep" aria-hidden="true">
                    ·
                  </span>
                  <span>Created {formatShortDate(draft.createdAt)}</span>
                </>
              )}
            </div>

            <textarea
              ref={titleRef}
              id="drawer-title"
              className="drawer-title"
              rows={1}
              value={draft.title}
              placeholder={isNew ? 'Name your task…' : 'Untitled task'}
              onChange={(event) => {
                patch({ title: event.target.value })
                autoGrow(event.currentTarget)
              }}
              onKeyDown={handleTitleKey}
              aria-label="Task title"
              maxLength={140}
            />

            {isNew && (
              <p className="drawer-new-hint">
                Give it a clear name, then shape the details below.
              </p>
            )}

            <div className="drawer-section">
              <div className="section-head">
                <span className="section-label">Properties</span>
              </div>
              <div className="prop-grid">
                <label className="prop-field">
                  <span className="prop-caption">Label</span>
                  <span className="prop-control">
                    <span
                      className="prop-dot"
                      style={{ background: label.color }}
                      aria-hidden="true"
                    />
                    <select
                      value={draft.labelId}
                      onChange={(event) => {
                        patch({ labelId: event.target.value })
                        playSound('tap')
                      }}
                      aria-label="Label"
                    >
                      {LABEL_LIST.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="select-chevron"
                      size={15}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </span>
                </label>

                <label className="prop-field">
                  <span className="prop-caption">Priority</span>
                  <span className="prop-control">
                    <span
                      className="prop-dot"
                      style={{ background: PRIORITY_META[draft.priority].color }}
                      aria-hidden="true"
                    />
                    <select
                      value={draft.priority}
                      onChange={(event) => {
                        patch({ priority: event.target.value as Priority })
                        playSound('tap')
                      }}
                      aria-label="Priority"
                    >
                      {PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                          {PRIORITY_META[priority].label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="select-chevron"
                      size={15}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </span>
                </label>

                <label className="prop-field">
                  <span className="prop-caption">Lane</span>
                  <span className="prop-control">
                    <span
                      className="prop-dot"
                      style={{ background: lane?.accent ?? 'var(--ink-faint)' }}
                      aria-hidden="true"
                    />
                    <select
                      value={laneId}
                      onChange={(event) => handleLaneChange(event.target.value)}
                      aria-label="Lane"
                    >
                      {columns.map((column) => (
                        <option key={column.id} value={column.id}>
                          {column.title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="select-chevron"
                      size={15}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </span>
                </label>

                <label className="prop-field">
                  <span className="prop-caption">Due date</span>
                  <span className={`prop-control date-control${draft.dueDate ? ' has-value' : ''}`}>
                    <CalendarDays
                      className="date-icon"
                      size={15}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    {!draft.dueDate && (
                      <span className="date-placeholder" aria-hidden="true">
                        Add a date
                      </span>
                    )}
                    <input
                      type="date"
                      value={draft.dueDate ?? ''}
                      onChange={(event) => {
                        patch({ dueDate: event.target.value || null })
                        playSound('tap')
                      }}
                      aria-label="Due date"
                    />
                    {draft.dueDate && (
                      <button
                        type="button"
                        className="date-clear"
                        onClick={(event) => {
                          event.preventDefault()
                          patch({ dueDate: null })
                          playSound('tap')
                        }}
                        aria-label="Clear due date"
                        title="Clear due date"
                      >
                        <X size={12} strokeWidth={2.6} aria-hidden="true" />
                      </button>
                    )}
                  </span>
                </label>
              </div>
            </div>

            <div className="drawer-section">
              <div className="section-head">
                <span className="section-label">Assignees</span>
                <span className="section-count">
                  {draft.assigneeIds.length > 0
                    ? `${draft.assigneeIds.length} assigned`
                    : 'Unassigned'}
                </span>
              </div>
              <div className="assignee-list">
                {TEAM_MEMBERS.map((member) => {
                  const active = draft.assigneeIds.includes(member.id)
                  return (
                    <button
                      key={member.id}
                      type="button"
                      className={`assignee-chip${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleAssignee(member.id)}
                      title={`${member.name} · ${member.role}`}
                    >
                      <Avatar id={member.id} size={24} />
                      <span>{member.name.split(' ')[0]}</span>
                      {active && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="drawer-section">
              <div className="section-head">
                <span className="section-label">Description</span>
              </div>
              <textarea
                ref={descRef}
                className="drawer-desc"
                value={draft.description}
                placeholder="Add context, links, or notes…"
                onChange={(event) => {
                  patch({ description: event.target.value })
                  autoGrow(event.currentTarget, 88)
                }}
                aria-label="Description"
              />
            </div>

            <div className="drawer-section">
              <div className="section-head">
                <span className="section-label">
                  <ListChecks size={14} strokeWidth={2.3} aria-hidden="true" />
                  Checklist
                </span>
                <span className={`section-count${allDone ? ' is-done' : ''}`}>
                  {totalCount === 0 ? (
                    'No subtasks'
                  ) : allDone ? (
                    <>
                      <CheckCircle2 size={13} strokeWidth={2.5} aria-hidden="true" />
                      All done
                    </>
                  ) : (
                    `${doneCount} of ${totalCount} done`
                  )}
                </span>
              </div>

              {totalCount > 0 && (
                <div
                  className="drawer-progress"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={checkPct}
                  aria-label="Checklist progress"
                >
                  <span
                    style={
                      {
                        width: `${checkPct}%`,
                        '--bar-color': allDone ? 'var(--emerald)' : label.color,
                      } as CSSProperties
                    }
                  />
                </div>
              )}

              {totalCount > 0 && (
                <div className="check-list">
                  {draft.checklist.map((item) => (
                    <div key={item.id} className={`check-row${item.done ? ' is-done' : ''}`}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.done}
                        className="check-box"
                        onClick={(event) => toggleCheck(item.id, event)}
                        aria-label={`${item.done ? 'Mark as not done' : 'Mark as done'}: ${item.text}`}
                      >
                        {item.done && <Check size={12} strokeWidth={3.2} aria-hidden="true" />}
                      </button>
                      <span className="check-text">{item.text}</span>
                      <button
                        type="button"
                        className="row-delete"
                        onClick={() => removeCheck(item.id)}
                        aria-label={`Delete subtask: ${item.text}`}
                        title="Delete subtask"
                      >
                        <X size={14} strokeWidth={2.4} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form className="check-add" onSubmit={addCheck}>
                <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
                <input
                  value={newStep}
                  onChange={(event) => setNewStep(event.target.value)}
                  placeholder="Add a subtask…"
                  aria-label="New subtask"
                  maxLength={90}
                />
                {newStep.trim() && (
                  <button type="submit" className="check-add-btn">
                    Add
                  </button>
                )}
              </form>
            </div>

            <div className="drawer-section">
              <div className="section-head">
                <span className="section-label">
                  <MessageCircle size={14} strokeWidth={2.3} aria-hidden="true" />
                  Comments
                </span>
                <span className="section-count">
                  {draft.comments.length === 0
                    ? 'Start the thread'
                    : `${draft.comments.length} ${draft.comments.length === 1 ? 'comment' : 'comments'}`}
                </span>
              </div>

              {draft.comments.length > 0 && (
                <div className="comment-list">
                  {draft.comments.map((comment) => {
                    const author = MEMBERS[comment.authorId] ?? MEMBERS.you
                    return (
                      <div key={comment.id} className="comment">
                        <Avatar id={author.id} size={28} />
                        <div className="comment-bubble">
                          <div className="comment-head">
                            <span className="comment-author">{author.name}</span>
                            <span className="comment-time">{relativeTime(comment.createdAt)}</span>
                          </div>
                          <p className="comment-text">{comment.text}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <form className="comment-form" onSubmit={addComment}>
                <Avatar id={CURRENT_USER_ID} size={28} />
                <div className="comment-input-wrap">
                  <input
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder="Write a comment…"
                    aria-label="Write a comment"
                    maxLength={280}
                  />
                  <button
                    type="submit"
                    className="send-btn"
                    disabled={!commentText.trim()}
                    aria-label="Post comment"
                    title="Post comment"
                  >
                    <Send size={15} strokeWidth={2.3} aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <footer className="drawer-foot">
          {isNew ? (
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
          ) : (
            <button
              type="button"
              className="btn-danger-ghost"
              onClick={() => onDelete(draft.id)}
            >
              <Trash2 size={15} strokeWidth={2.2} aria-hidden="true" />
              Delete task
            </button>
          )}
          <div className="drawer-foot-right">
            {!isNew && (
              <span className="save-note">
                <CheckCircle2 size={14} strokeWidth={2.4} aria-hidden="true" />
                Saved automatically
              </span>
            )}
            {isNew ? (
              <button
                type="button"
                className="btn btn-primary drawer-submit"
                onClick={submitNew}
                disabled={!draft.title.trim() || !laneId}
                title="Create task (Ctrl/⌘ + Enter)"
              >
                <Plus size={16} strokeWidth={2.8} aria-hidden="true" />
                Create task
              </button>
            ) : (
              <button type="button" className="btn btn-primary drawer-submit" onClick={onClose}>
                <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                Done
              </button>
            )}
          </div>
        </footer>
      </aside>
    </div>
  )
}
