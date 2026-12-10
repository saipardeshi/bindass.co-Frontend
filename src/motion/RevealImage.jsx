import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { EASE, DURATION } from './tokens'

/* An image that unveils itself through a clipping mask as it scrolls into view,
   settling from a slight zoom, then drifts gently (parallax) while you scroll past. */
export default function RevealImage({ src, alt, className = '', imgClassName = '', from = 'bottom', parallax = 8, ...imgProps }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`])

  const hidden = {
    bottom: 'inset(100% 0% 0% 0%)',
    left: 'inset(0% 100% 0% 0%)',
    right: 'inset(0% 0% 0% 100%)',
  }[from]

  return (
    <motion.div
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      initial={{ clipPath: hidden }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: DURATION.slow, ease: EASE }}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        {...imgProps}
        style={{ y }}
        initial={{ scale: 1.25 }}
        whileInView={{ scale: 1.12 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: DURATION.cinematic, ease: EASE }}
        className={`w-full h-[120%] -mt-[10%] object-cover ${imgClassName}`}
      />
    </motion.div>
  )
}
