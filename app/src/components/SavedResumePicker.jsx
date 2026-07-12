import { useState, useEffect } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import { loadResumes, removeResume, syncResumes, onResumesChanged, SOURCE_LABEL, fmtResumeDate } from '../lib/resumes.js'
import { useLang } from '../i18n.jsx'

// Load-only résumé library picker for the Pro builders. Mirrors the menu in
// New Analysis (lib/resumes.js) so a saved/built résumé can be reused as the
// source without re-uploading. Self-syncing: no-ops cleanly when signed out.
export default function SavedResumePicker({ onPick }) {
  const { t } = useLang()
  const [items, setItems] = useState(loadResumes)
  const [open, setOpen] = useState(false)

  useEffect(() => { syncResumes().then(setItems).catch(() => {}) }, [])
  // Stay in sync with every other résumé list (Builder rail, New Analysis).
  useEffect(() => onResumesChanged(list => setItems(list)), [])

  async function del(id) { setItems(await removeResume(id)) }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-all hover:opacity-80"
        style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}
        title={t('Use one of your saved résumés as the basis')}
      >
        <FolderOpen className="w-3 h-3" />
        {t('Saved résumés')}{items.length > 0 ? ` (${items.length})` : ''}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute left-0 mt-1 w-72 max-h-80 overflow-y-auto rounded-lg shadow-xl z-30 p-1.5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)' }}>
            {items.length === 0 ? (
              <p className="text-xs px-2 py-3 text-center" style={{ color: 'var(--text-muted)' }}>
                {t('No saved résumés yet. Upload or build one and it’s kept here for next time.')}
              </p>
            ) : (
              items.map(r => (
                <div key={r.id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-black/5 dark:hover:bg-white/5">
                  <button onClick={() => { onPick?.(r.text || '', r); setOpen(false) }} className="flex-1 min-w-0 text-left">
                    <span className="block text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{r.name}</span>
                    <span className="block text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {t(SOURCE_LABEL[r.source] || 'Saved')} · {fmtResumeDate(r.date)} · {(r.text?.length || 0).toLocaleString()} {t('chars')}
                    </span>
                  </button>
                  <button onClick={() => del(r.id)} title={t('Delete')} className="shrink-0 opacity-50 hover:opacity-100" style={{ color: '#b91c1c' }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
