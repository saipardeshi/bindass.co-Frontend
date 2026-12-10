import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './tokens'

/* Card → product page: the clicked photo glides and grows into the product page's main photo
   (browser View Transitions). Browsers without support, and reduced-motion visitors,
   simply navigate. */
export function navigateWithMorph(navigate, to, sourceEl, name) {
  if (!document.startViewTransition || prefersReducedMotion() || !sourceEl) {
    navigate(to)
    return
  }
  // name only the clicked card, so a product shown twice on a page never clashes
  sourceEl.style.viewTransitionName = name
  document.documentElement.classList.add('vt-active')
  const t = document.startViewTransition(() => {
    sourceEl.style.viewTransitionName = ''
    flushSync(() => navigate(to))
  })
  t.finished.finally(() => document.documentElement.classList.remove('vt-active'))
}

export const morphName = (slug) => `p-${String(slug).replace(/[^a-z0-9-]/gi, '')}`
