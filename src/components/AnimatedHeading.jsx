import { motion } from 'framer-motion'
import { EASE } from '../motion/tokens'

/* Masked word-by-word rise — same reveal as the home hero headline. */
export default function AnimatedHeading({ children, as = 'h1', className = '', delay = 0, stagger = 0.08 }) {
  const text = String(children)
  const Tag = motion[as] || motion.h1
  const words = text.split(' ')

  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom pb-[0.08em]">
          <motion.span
            className="inline-block"
            initial={{ y: '110%', opacity: 0.001 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ delay: delay + i * stagger, duration: 0.9, ease: EASE }}
          >
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}
