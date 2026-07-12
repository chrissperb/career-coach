// Shared résumé → PDF download. Opens the rendered HTML in a new window,
// auto-fits it to the chosen page count (shrink-only, readable floor), and
// triggers the print dialog. Used by the Résumé Builder and by the Job Match
// results page (download the résumé already tailored for that role).
import { render as renderDesigned } from './resumeTemplates/designed.js'
import { render as renderAts } from './resumeTemplates/atsClean.js'

// Render a structured résumé to printable HTML for the given layout.
export function renderResumeHtml(resume, { layout = 'designed', palette = 'blue', photo = null } = {}) {
  return layout === 'ats' ? renderAts(resume) : renderDesigned(resume, { palette, photo })
}

// Print/download already-rendered HTML. `length` is the target page count (1|2),
// `layout` selects the usable-height budget. Returns '' on success or an error
// key the caller can surface (e.g. pop-up blocked).
export function downloadResumeHtml(html, { length = 2, layout = 'designed' } = {}) {
  if (!html) return 'empty'
  const w = window.open('', '_blank')
  if (!w) return 'popup-blocked'
  w.document.write(html); w.document.close()
  const fit = () => {
    try {
      // Usable px per US-Letter page at 96dpi. ATS has .42in margins; the
      // designed layout is @page margin:0 (near full 11in page).
      const pagePx = layout === 'ats' ? 980 : 1048
      const contentH = w.document.body.scrollHeight
      if (contentH > 0) {
        const scale = Math.max(0.52, Math.min(1, (length * pagePx) / contentH))
        if (scale < 0.999) w.document.body.style.zoom = String(scale)
      }
    } catch {}
    try { w.focus(); w.print() } catch {}
  }
  // Measure AFTER the web font (DM Sans) loads — measuring with the fallback
  // font gives the wrong height and lets résumés overflow to 3 pages.
  const ready = w.document.fonts && w.document.fonts.ready
  if (ready && ready.then) ready.then(() => setTimeout(fit, 200)).catch(() => setTimeout(fit, 600))
  else setTimeout(fit, 600)
  return ''
}

// Convenience: render + download a structured résumé in one call.
export function downloadResume(resume, opts = {}) {
  return downloadResumeHtml(renderResumeHtml(resume, opts), opts)
}
