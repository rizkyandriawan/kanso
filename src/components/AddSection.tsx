import { useState, type CSSProperties, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { SECTION_ACCENTS } from '../data/seed'
import { usePresence } from '../hooks/usePresence'
import { playSound } from '../lib/sound'

interface AddSectionProps {
  onAdd: (title: string, accent: string) => void
}

export function AddSection({ onAdd }: AddSectionProps) {
  const [open, setOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const [title, setTitle] = useState('')
  const [accent, setAccent] = useState(SECTION_ACCENTS[4].value)
  const { mounted: formMounted, closing: formClosing } = usePresence(open, 160)

  const close = () => {
    setOpen(false)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    onAdd(trimmed, accent)
    setOpen(false)
  }

  if (!formMounted) {
    return (
      <button
        type="button"
        className={`add-section${hasOpened ? ' is-returning' : ''}`}
        onClick={() => {
          playSound('tap')
          setTitle('')
          setHasOpened(true)
          setOpen(true)
        }}
        aria-label="Add a new section"
      >
        <span className="add-section-plus" aria-hidden="true">
          <Plus size={18} strokeWidth={2.4} />
        </span>
        <span className="add-section-text">Add section</span>
      </button>
    )
  }

  return (
    <form
      className={`add-section-form${formClosing ? ' is-closing' : ''}`}
      onSubmit={handleSubmit}
    >
      <div className="add-section-head">
        <span>New section</span>
        <button type="button" className="mini-x" onClick={close} aria-label="Cancel new section">
          <X size={14} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <input
        autoFocus
        className="text-input"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Section name"
        aria-label="Section name"
        maxLength={28}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            close()
          }
        }}
      />
      <div className="accent-row" role="group" aria-label="Section accent color">
        {SECTION_ACCENTS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`accent-dot${accent === item.value ? ' is-active' : ''}`}
            style={{ '--dot-color': item.value } as CSSProperties}
            onClick={() => {
              setAccent(item.value)
              playSound('tap')
            }}
            aria-label={item.name}
            aria-pressed={accent === item.value}
            title={item.name}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="add-section-actions">
        <button type="button" className="btn-ghost btn-sm" onClick={close}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary btn-sm" disabled={!title.trim()}>
          Add section
        </button>
      </div>
    </form>
  )
}
