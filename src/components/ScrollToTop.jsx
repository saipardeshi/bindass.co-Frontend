import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getLenis } from '../motion/lenisInstance'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  // layout effect: runs before paint, so a page (and a card→product morph) always opens at the top
  useLayoutEffect(() => {
    const lenis = getLenis()
    if (hash) {
      const element = document.getElementById(hash.substring(1))
      if (element) {
        if (lenis) lenis.scrollTo(element, { offset: -80 })
        else element.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}
