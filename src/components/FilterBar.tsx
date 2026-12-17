import { useRef, useState, type CSSProperties } from 'react'
import { Ellipsis, GripVertical, LayoutGrid, RotateCcw, X } from 'lucide-react'
import { LABEL_LIST } from '../data/seed'
import { useClickOutside } from '../hooks/useClickOutside'
import { usePresence } from '../hooks/usePresence'
import { playSound } from '../lib/sound'

interface FilterBarProps {
  labelCounts: Record<string, number>
  totalCards: number
  shownCards: number
  activeLabels: string[]
  filterActive: boolean
  onToggleLabel: (labelId: string) => void
  onClearLabels: () => void
  onClearFilters: () => void
  onResetDemo: () => void
}

export function FilterBar({
  labelCounts,
  totalCards,
  shownCards,
  activeLabels,
  filterActive,
  onToggleLabel,
  onClearLabels,
  onClearFilters,
  onResetDemo,
}: FilterBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen)
  const { mounted: menuMounted, closing: menuClosing } = usePresence(menuOpen, 120)
  const allActive = activeLabels.length === 0

  return (
    <section className="filter-bar" aria-label="Filter tasks by label">
      <div className="filter-chips">
        <button
          type="button"
          className={`chip chip-all${allActive ? ' is-active' : ''}`}
          aria-pressed={allActive}
          onClick={() => {
            if (activeLabels.length === 0) return
            playSound('tap')
            onClearLabels()
          }}
        >
          <LayoutGrid size={13} strokeWidth={2.3} aria-hidden="true" />
          All
          <span className="chip-count">{totalCards}</span>
        </button>
        {LABEL_LIST.map((label) => {
          const active = activeLabels.includes(label.id)
          return (
            <button
              key={label.id}
              type="button"
              className={`chip${active ? ' is-active' : ''}`}
              style={{ '--chip-color': label.color } as CSSProperties}
              aria-pressed={active}
              onClick={() => {
                playSound('tap')
                onToggleLabel(label.id)
              }}
            >
              <span className="chip-dot" aria-hidden="true" />
              {label.name}
              <span className="chip-count">{labelCounts[label.id] ?? 0}</span>
            </button>
          )
        })}
      </div>

      <div className="filter-right">
        {filterActive ? (
          <div className="filter-summary" role="status">
            <span>
              Showing <strong>{shownCards}</strong> of {totalCards}
            </span>
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                playSound('tap')
                onClearFilters()
              }}
            >
              Clear filters
              <X size={13} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <span className="filter-hint">
            <GripVertical size={14} strokeWidth={2.2} aria-hidden="true" />
            Drag cards between lanes · click any card to open
          </span>
        )}

        <div className="menu-wrap" ref={menuRef}>
          <button
            type="button"
            className={`icon-btn soft${menuOpen ? ' is-active' : ''}`}
            onClick={() => {
              playSound('tap')
              setMenuOpen((open) => !open)
            }}
            aria-label="Board options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="Board options"
          >
            <Ellipsis size={18} strokeWidth={2.2} aria-hidden="true" />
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
                  onResetDemo()
                }}
              >
                <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
                Reset demo board
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
