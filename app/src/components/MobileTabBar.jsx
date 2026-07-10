import { Target, MessagesSquare, PenLine, Plus } from 'lucide-react'
import { Lamp } from './GenieMenu.jsx'

// The fixed bottom navigation — the heart of the native-feel shell. Puts the
// three primary sections plus the controls menu and "New analysis" within thumb
// reach, freeing the top bar to carry only the job picker (as on desktop).
// Mounted only on phones.
const TAB_ICONS = {
  analysis: Target,
  interview: MessagesSquare,
  builder: PenLine,
}

// Shorter labels so five items breathe on a narrow bar.
const SHORT_LABEL = {
  interview: 'Interview',
}

const AMBER = '#fbbf24'

export default function MobileTabBar({ tabs, activeTab, onSelect, onMenu, onNewAnalysis, t }) {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 cc-tabbar-pad"
      style={{ background: 'var(--bg-header)', borderTop: '2px solid var(--border-header)' }}
      data-tour="nav"
    >
      <div className="flex items-stretch">
        {tabs.map(tab => {
          const Icon = TAB_ICONS[tab.id]
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => onSelect(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[3.5rem] active:opacity-70 transition-opacity"
              style={{ color: active ? AMBER : 'var(--text-header-muted)' }}
            >
              {Icon && <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 2} />}
              <span className="text-[11px] font-semibold leading-none">{t(SHORT_LABEL[tab.id] || tab.label)}</span>
            </button>
          )
        })}

        {/* The Coach's Lamp — the desktop's floating menu, brought to the bar.
            Same brass glyph and gentle bob; a tap opens the controls sheet. */}
        <button
          onClick={onMenu}
          aria-label={t('Open menu')}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[3.5rem] active:opacity-70 transition-opacity"
          style={{ color: 'var(--text-header-muted)' }}
        >
          <span className="h-[22px] flex items-center justify-center cc-lamp-bob">
            <Lamp width={32} height={22} />
          </span>
          <span className="text-[11px] font-semibold leading-none">{t('Menu')}</span>
        </button>

        {/* New analysis — the accented primary action, held at the trailing edge. */}
        <button
          onClick={onNewAnalysis}
          data-tour="new-analysis-btn"
          aria-label={t('New analysis')}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[3.5rem] active:opacity-70 transition-opacity"
          style={{ color: 'var(--text-header-muted)' }}
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{ background: AMBER, color: '#2c1f14' }}
          >
            <Plus className="w-5 h-5" strokeWidth={2.6} />
          </span>
          <span className="text-[11px] font-semibold leading-none">{t('New')}</span>
        </button>
      </div>
    </nav>
  )
}
