import { Plus, Rocket, TrendingUp } from 'lucide-react'
import type { BoardStats } from '../lib/board'
import { dateOffset, formatMonthDay, parseISODate } from '../lib/date'
import { ProgressRing } from './ProgressRing'

interface HeroProps {
  title: string
  stats: BoardStats
  onNewTask: () => void
}

export function Hero({ title, stats, onNewTask }: HeroProps) {
  const words = (title.trim() || 'Untitled board').split(/\s+/)
  const accentWord = words[words.length - 1]
  const lead = words.slice(0, -1).join(' ')
  const launchDate = formatMonthDay(parseISODate(dateOffset(8)))

  return (
    <section className="hero" aria-labelledby="board-heading">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-chip">
            <span className="pulse-dot" aria-hidden="true" />
            Product · Sprint 14
          </span>
          <span className="eyebrow-sep" aria-hidden="true">
            /
          </span>
          <span className="eyebrow-date">
            <Rocket size={13} strokeWidth={2.2} aria-hidden="true" />
            Launch day · {launchDate}
          </span>
        </div>
        <h1 id="board-heading">
          {lead && (
            <>
              {lead} <em>{accentWord}</em>
            </>
          )}
          {!lead && <em>{accentWord}</em>}
          <span className="title-dot" aria-hidden="true">
            .
          </span>
        </h1>
        <p className="hero-sub">
          Everything in motion for launch day — calm, clear, and on track. Drag a card, open one
          up, or add something new.
        </p>
      </div>

      <div className="hero-side">
        <div className="progress-card" title="Subtasks completed across every card">
          <ProgressRing value={stats.percent} />
          <div className="progress-copy">
            <span className="progress-kicker">Overall progress</span>
            <strong>
              {stats.doneSubtasks} <span>of {stats.totalSubtasks} subtasks</span>
            </strong>
            <span className="progress-status">
              <TrendingUp size={13} strokeWidth={2.4} aria-hidden="true" />
              On track for launch
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary new-task-btn"
          onClick={onNewTask}
          title="New task (N)"
        >
          <span className="btn-plus" aria-hidden="true">
            <Plus size={15} strokeWidth={2.9} />
          </span>
          New task
        </button>
      </div>
    </section>
  )
}
