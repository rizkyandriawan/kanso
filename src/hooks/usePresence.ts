import { useEffect, useState } from 'react'

// Keeps an element mounted for `duration` ms after `open` flips to false so an exit animation can play.
export function usePresence(open: boolean, duration: number) {
  const [mounted, setMounted] = useState(open)

  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open || !mounted) return
    const timer = window.setTimeout(() => setMounted(false), duration)
    return () => window.clearTimeout(timer)
  }, [open, mounted, duration])

  return { mounted: open || mounted, closing: !open && mounted }
}
