import type { CSSProperties } from 'react'
import { Check, Sparkles, Trash2, X } from 'lucide-react'
import type { ToastItem } from '../types'

interface ToastsProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
  onAction: (toast: ToastItem) => void
}

export function Toasts({ toasts, onDismiss, onAction }: ToastsProps) {
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const tone = toast.tone ?? 'default'
        const duration = toast.duration ?? 3400
        return (
          <div
            key={toast.id}
            className={`toast toast-${tone}${toast.leaving ? ' is-leaving' : ''}`}
            role="status"
            style={{ '--toast-life': `${duration}ms` } as CSSProperties}
          >
            <span className="toast-icon" aria-hidden="true">
              {tone === 'success' ? (
                <Check size={14} strokeWidth={3} />
              ) : tone === 'danger' ? (
                <Trash2 size={14} strokeWidth={2.4} />
              ) : (
                <Sparkles size={14} strokeWidth={2.4} />
              )}
            </span>
            <div className="toast-text">
              <span className="toast-message">{toast.message}</span>
              {toast.description && <span className="toast-desc">{toast.description}</span>}
            </div>
            {toast.action && (
              <button type="button" className="toast-action" onClick={() => onAction(toast)}>
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className="toast-close"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <span className="toast-timer" aria-hidden="true" />
          </div>
        )
      })}
    </div>
  )
}
