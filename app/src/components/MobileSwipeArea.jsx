import { useRef } from 'react'

// Wraps the mobile content area and turns a horizontal drag into a tab change,
// the way native apps let you swipe between sections. Only mounted on phones.
//
// Two guards keep it from fighting the rest of the UI:
//  • It ignores gestures that begin inside a horizontally-scrollable element
//    (the filter strips, the Upskilling tiers, the job-picker dropdown) so those
//    keep scrolling normally.
//  • It only fires when the drag is decisively horizontal and past a threshold,
//    so ordinary vertical scrolling never flips a tab.
export default function MobileSwipeArea({ onNext, onPrev, canNext, canPrev, children }) {
  const rootRef = useRef(null)
  const start = useRef(null)
  const skip = useRef(false)

  function startsInHorizontalScroller(el) {
    const root = rootRef.current
    while (el && el !== root) {
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = window.getComputedStyle(el).overflowX
        if (ox === 'auto' || ox === 'scroll') return true
      }
      el = el.parentElement
    }
    return false
  }

  function onTouchStart(e) {
    if (e.touches.length !== 1) { start.current = null; skip.current = true; return }
    const tch = e.touches[0]
    start.current = { x: tch.clientX, y: tch.clientY }
    skip.current = startsInHorizontalScroller(e.target)
  }

  function onTouchEnd(e) {
    const s = start.current
    start.current = null
    if (!s || skip.current) return
    const tch = e.changedTouches[0]
    const dx = tch.clientX - s.x
    const dy = tch.clientY - s.y
    // Decisive horizontal swipe: past 64px and clearly more sideways than vertical.
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    if (dx < 0 && canNext) onNext()
    else if (dx > 0 && canPrev) onPrev()
  }

  return (
    <div ref={rootRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {children}
    </div>
  )
}
