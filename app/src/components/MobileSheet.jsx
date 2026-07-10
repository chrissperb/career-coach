import { useEffect } from 'react'
import { X } from 'lucide-react'

// A reusable bottom sheet — the native-feeling replacement for the desktop's
// floating menus and dropdowns. Slides up from the bottom edge, dims the page
// behind it, honors the iOS home-bar safe area, and dismisses on backdrop tap
// or Escape. Only ever mounted inside the mobile shell.
export default function MobileSheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    // Freeze the page behind the sheet so only the sheet scrolls.
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 cc-sheet-backdrop" onClick={onClose} />
      <div
        className="relative rounded-t-2xl overflow-hidden cc-sheet-panel"
        style={{ background: 'var(--surface-card)', boxShadow: '0 -12px 40px rgba(0,0,0,0.35)' }}
      >
        {/* Grab handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <span className="block w-10 h-1.5 rounded-full" style={{ background: 'var(--border-card)' }} />
        </div>
        <div className="flex items-center justify-between px-5 pb-3 pt-1">
          <h2 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 -mr-2 flex items-center justify-center rounded-full active:opacity-60"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div
          className="px-3 pb-2 overflow-y-auto"
          style={{ maxHeight: 'calc(80vh - 4rem)', paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
