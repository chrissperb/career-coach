import { useState } from 'react'
import { Upload } from 'lucide-react'
import SavedResumePicker from './SavedResumePicker.jsx'
import { useLang } from '../i18n.jsx'

// Use the lifted state when a parent provides it (BuilderView shares the
// Starting Block material across both builders); otherwise fall back to
// component-local state so standalone usage keeps working.
export function useLiftedState(value, setter, initial) {
  const local = useState(initial)
  return setter ? [value, setter] : local
}

// "Starting Block" (PT-BR: "Ponto de Partida") — the source material + links that
// seed a build. Merges the old "Using this analysis" source box and the LinkedIn
// field into one compact card, shared by the Résumé and Website builders so they
// stay consistent and don't eat vertical space.
const card = { background: 'var(--bg-input)', border: '1px solid var(--border-input)', borderRadius: '6px', padding: '12px' }
const input = { background: 'var(--bg-card)', border: '1px solid var(--border-input)', borderRadius: '6px', color: 'var(--text-primary)', outline: 'none' }

export default function StartingBlock({ uploads = [], fileRef, onFiles, onPickSaved, onClear, linkedin, setLinkedin }) {
  const { t } = useLang()
  return (
    <div style={card} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>{t('Starting Block')}</label>
        {uploads.length > 0 && (
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{t('Using uploaded résumé')}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SavedResumePicker onPick={onPickSaved} />
        <button onClick={() => fileRef.current?.click()} disabled={uploads.length >= 3}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium disabled:opacity-40"
          style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
          <Upload className="w-3 h-3" /> {t('Upload résumé')} ({uploads.length}/3)
        </button>
        {uploads.map((u, i) => <span key={i} className="text-xs truncate max-w-[120px]" style={{ color: 'var(--text-muted)' }}>{u.name}</span>)}
        {onClear && uploads.length > 0 && (
          <button onClick={onClear} className="text-xs underline" style={{ color: 'var(--text-muted)' }}>{t('clear')}</button>
        )}
        <input ref={fileRef} type="file" accept=".pdf,.txt" multiple onChange={onFiles} className="hidden" />
      </div>

      <input value={linkedin} onChange={e => setLinkedin(e.target.value)} placeholder={t('LinkedIn or personal website URL')}
        className="w-full text-sm px-3 py-2" style={input} />
    </div>
  )
}
