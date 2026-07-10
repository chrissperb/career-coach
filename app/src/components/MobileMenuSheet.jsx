import { Moon, Sun, HelpCircle, Cloud, CloudOff, Compass, Megaphone, Newspaper } from 'lucide-react'
import MobileSheet from './MobileSheet.jsx'

// The mobile controls sheet — the same actions the desktop's floating "Coach's
// Lamp" (GenieMenu) fans out, presented as a tap-friendly list. Kept in lockstep
// with GenieMenu's item set so nothing is lost on a phone.
function Row({ icon: Icon, iconColor, flag, label, trailing, active, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active != null ? !!active : undefined}
      className="w-full flex items-center gap-3.5 px-3 py-3.5 rounded-xl active:opacity-70 transition-colors"
      style={active ? { background: 'var(--surface-tint)' } : undefined}
    >
      <span
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ background: 'var(--surface-input)', color: iconColor || 'var(--text-secondary)' }}
      >
        {flag
          ? <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{flag}</span>
          : <Icon className="w-[18px] h-[18px]" />}
      </span>
      <span className="flex-1 text-left font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>{label}</span>
      {trailing && <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{trailing}</span>}
    </button>
  )
}

export default function MobileMenuSheet({
  open, onClose, t,
  darkMode, onToggleTheme,
  lang, onToggleLang,
  companion, onToggleCompanion,
  onTour, user, onSync, onThePost, onClassifieds,
}) {
  // Navigational actions dismiss the sheet before running; in-place toggles
  // (theme / language / companion) keep it open so the change is visible.
  const act = fn => () => { onClose(); fn?.() }

  return (
    <MobileSheet open={open} onClose={onClose} title={t('Menu')}>
      <div className="space-y-0.5">
        <Row
          icon={user ? Cloud : CloudOff}
          iconColor={user ? '#6ee7b7' : '#d4a56a'}
          label={user ? t('Synced') : t('Sign in to sync')}
          active={!!user}
          onClick={act(onSync)}
        />
        <Row icon={HelpCircle} label={t('Take a tour')} onClick={act(onTour)} />
        {onThePost && <Row icon={Megaphone} iconColor="#8ec3ea" label={t('The Post')} onClick={act(onThePost)} />}
        {onClassifieds && <Row icon={Newspaper} iconColor="#d8c9a3" label={t('Classifieds')} onClick={act(onClassifieds)} />}

        <div className="my-1.5 h-px mx-3" style={{ background: 'var(--border-card)' }} />

        <Row
          icon={Compass}
          label={companion === 'true' ? t('Companion on') : t('Companion')}
          active={companion === 'true'}
          onClick={() => onToggleCompanion(companion !== 'true')}
        />
        <Row
          icon={darkMode ? Sun : Moon}
          label={darkMode ? t('Light mode') : t('Dark mode')}
          onClick={onToggleTheme}
        />
        <Row
          flag={lang === 'pt' ? '🇧🇷' : '🇺🇸'}
          label={lang === 'pt' ? t('English') : t('Português')}
          onClick={onToggleLang}
        />
      </div>
    </MobileSheet>
  )
}
