import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { prefersReducedMotion, isFinePointer } from './tokens'
import { setLenis } from './lenisInstance'

/* Momentum scrolling (Lenis) for mouse / trackpad on desktop.
   Phones keep their own native scrolling (already smooth, and cheaper on battery),
   and anyone who asks for reduced motion gets normal scrolling. */
export default function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion() || !isFinePointer()) return
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      // let modals, drawers and scrollable lists scroll themselves
      prevent: (node) => !!node.closest?.('[data-lenis-prevent], [role="dialog"]'),
    })
    setLenis(lenis)
    let raf = requestAnimationFrame(function loop(time) {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      setLenis(null)
    }
  }, [])

  return null
}
