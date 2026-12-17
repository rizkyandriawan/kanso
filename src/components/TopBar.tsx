import type { MouseEvent, RefObject } from 'react'
import { Moon, Search, Sun, Volume2, VolumeX, X } from 'lucide-react'
import { MEMBER_LIST } from '../data/seed'
import type { Theme } from '../lib/storage'
import { playSound } from '../lib/sound'
import { AvatarStack } from './Avatar'
import { LogoMark } from './LogoMark'

interface TopBarProps {
  theme: Theme
  soundOn: boolean
  query: string
  searchRef: RefObject<HTMLInputElement | null>
  onQueryChange: (value: string) => void
  onToggleTheme: (event: MouseEvent<HTMLButtonElement>) => void
  onToggleSound: () => void
}

const TEAM_IDS = MEMBER_LIST.filter((member) => member.id !== 'you').map((member) => member.id)

export function TopBar({
  theme,
  soundOn,
  query,
  searchRef,
  onQueryChange,
  onToggleTheme,
  onToggleSound,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          type="button"
          className="brand"
          onClick={() => {
            playSound('tap')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          aria-label="Kanso — back to top"
        >
          <LogoMark />
          <span className="brand-name">Kanso</span>
          <span className="brand-badge">studio</span>
        </button>

        <label className={`search-box${query ? ' has-query' : ''}`}>
          <Search size={17} strokeWidth={2.2} aria-hidden="true" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search tasks, labels, people…"
            aria-label="Search tasks"
            autoComplete="off"
            spellCheck={false}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                if (query) onQueryChange('')
                else event.currentTarget.blur()
                event.stopPropagation()
              }
            }}
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => {
                playSound('tap')
                onQueryChange('')
                searchRef.current?.focus()
              }}
            >
              <X size={14} strokeWidth={2.6} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="search-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </label>

        <div className="topbar-right">
          <div className="top-presence" title="Your team is on this board">
            <AvatarStack ids={TEAM_IDS} max={4} size={28} />
            <span className="presence-label">
              <span className="presence-dot" aria-hidden="true" />5 online
            </span>
          </div>
          <div className="topbar-tools">
            <button
              type="button"
              className={`icon-btn tool-btn sound-btn${soundOn ? ' is-on' : ''}`}
              onClick={onToggleSound}
              aria-label={soundOn ? 'Mute sound effects' : 'Unmute sound effects'}
              aria-pressed={soundOn}
              title={soundOn ? 'Sound effects on' : 'Sound effects off'}
            >
              {soundOn ? (
                <Volume2 size={18} strokeWidth={2.1} aria-hidden="true" />
              ) : (
                <VolumeX size={18} strokeWidth={2.1} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="icon-btn tool-btn theme-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              <span className="theme-icon" key={theme}>
                {theme === 'light' ? (
                  <Moon size={18} strokeWidth={2.1} aria-hidden="true" />
                ) : (
                  <Sun size={18} strokeWidth={2.1} aria-hidden="true" />
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
