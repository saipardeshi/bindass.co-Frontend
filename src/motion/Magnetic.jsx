import { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { isFinePointer, prefersReducedMotion } from './tokens'

/* The wrapped button leans gently towards the cursor while it's near, then settles back.
   Mouse only; touch and reduced-motion get a normal button. */
export default function Magnetic({ children, strength = 0.28, className = '' }) {
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const spring = { stiffness: 180, damping: 18, mass: 0.5 }
  const sx = useSpring(x, spring)
  const sy = useSpring(y, spring)
  const on = isFinePointer() && !prefersReducedMotion()

  const onMove = (e) => {
    if (!on || e.pointerType !== 'mouse') return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const onLeave = () => { x.set(0); y.set(0) }

  return (
    <motion.div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} style={{ x: sx, y: sy }} className={`inline-flex ${className}`}>
      {children}
    </motion.div>
  )
}
