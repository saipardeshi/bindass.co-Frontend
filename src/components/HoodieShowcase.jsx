import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { getImageUrl } from '../utils/cloudinaryHelpers'
import { formatINR } from '../utils/formatCurrency'

/* One vivid backdrop per product, cycling. */
const STAGE_COLORS = ['#ea580c', '#16a34a', '#7c3aed', '#0284c7', '#e11d48', '#ca8a04', '#0d9488', '#c026d3']

/* The giant text behind the hoodie: the product name without "Hoodie" ("Club Black Hoodie" → CLUB BLACK).
   Two words on purpose: the hoodie covers the middle, so a single short word would disappear behind it. */
const wordOf = (name = '') => name.replace(/\bhoodie\b/i, '').trim().toUpperCase() || 'BINDASS'

// Bebas Neue is condensed (~0.45em per letter): size the word so it spans most of the screen
const wordSize = (word) => `${Math.min(24, 205 / word.length)}vw`

const photoOf = (p, width = 400) => (p?.images?.[0] ? getImageUrl(p.images[0], { width, height: Math.round(width * 1.17), crop: 'fill' }) : null)

// The hoodie on its own, photo background removed by Cloudinary (PNG keeps the transparency).
// Background removal has to be the first transformation in the URL.
const cutoutOf = (p) =>
  p?.images?.[0] ? getImageUrl(p.images[0], { width: 700, format: 'png', crop: 'limit', gravity: null }).replace('/upload/', '/upload/e_background_removal/') : null

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function HoodieShowcase({ products }) {
  const list = (products ?? []).filter((p) => p?.slug && p.images?.length).slice(0, 6)

  const sectionRef = useRef(null)
  const [idx, setIdx] = useState(0)

  const count = list.length
  const safeIdx = count ? idx % count : 0
  const product = list[safeIdx]
  const word = wordOf(product?.name)
  const stage = STAGE_COLORS[safeIdx % STAGE_COLORS.length]

  const [dir, setDir] = useState(1) // which way the hoodies are turning (for the spin-in)
  const go = useCallback((d) => {
    setDir(d)
    setIdx((i) => (count ? (i + d + count) % count : 0))
  }, [count])
  const still = prefersReducedMotion()

  // the giant word drifts against the mouse for depth
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const wordX = useSpring(useTransform(px, (v) => v * -34), { stiffness: 60, damping: 18 })
  const onPointerMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width - 0.5) * 2)
    py.set(((e.clientY - r.top) / r.height - 0.5) * 2)
  }
  const onPointerLeave = () => { px.set(0); py.set(0) }

  // the hoodie turns towards the mouse in 3D and shifts a little the other way from the word
  const tiltSpring = { stiffness: 70, damping: 20, mass: 0.9 } // smooth follow, no overshoot
  const tiltY = useSpring(useTransform(px, (v) => (still ? 0 : v * 16)), tiltSpring)
  const tiltX = useSpring(useTransform(py, (v) => (still ? 0 : v * -9)), tiltSpring)
  const hoodieX = useSpring(useTransform(px, (v) => (still ? 0 : v * 18)), tiltSpring)
  // light sheen that slides across the fabric as it turns
  const sheenX = useTransform(tiltY, [-16, 16], ['-35%', '35%'])

  // drag the hoodie sideways: it swings round in 3D; let go far enough and the next one spins in
  const dragX = useMotionValue(0)
  const dragTurn = useTransform(dragX, [-260, 0, 260], [-30, 0, 30])
  const onDragEnd = (_, info) => {
    if (info.offset.x < -90 || info.velocity.x < -500) go(1)
    else if (info.offset.x > 90 || info.velocity.x > 500) go(-1)
  }

  if (count === 0) return null

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      aria-label="The drop: hoodie showcase. Use the arrows to change hoodie."
      className="relative h-[88vh] min-h-[600px] max-h-[920px] overflow-hidden outline-none"
    >
      {/* colour field (eases from one backdrop to the next) */}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ backgroundColor: stage }}
        transition={{ duration: prefersReducedMotion() ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ zIndex: 0 }}
      />
      {/* light in the middle, dark at the edges + fade into the black page above/below */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 1,
          background:
            'radial-gradient(ellipse 60% 55% at 50% 48%, rgba(255,255,255,0.22), transparent 70%),' +
            'radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(0,0,0,0.55) 100%),' +
            'linear-gradient(to bottom, #000 0%, transparent 16%, transparent 78%, #000 100%)',
        }}
      />

      {/* giant word BEHIND the hoodie */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none pb-[6%]" style={{ zIndex: 2 }}>
        <motion.div style={{ x: wordX }}>
          <AnimatePresence mode="wait">
            <motion.h2
              key={`${product.slug}-${word}`}
              initial={{ opacity: 0, y: 60, filter: 'blur(14px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -60, filter: 'blur(14px)' }}
              transition={{ duration: prefersReducedMotion() ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="hero-text text-white whitespace-nowrap"
              style={{ fontSize: wordSize(word), textShadow: '0 24px 60px rgba(0,0,0,0.28)' }}
            >
              {word}
            </motion.h2>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* the real product photo (in front of the word), moving in 3D */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-[4%]" style={{ zIndex: 3, perspective: 1100 }}>
        {/* soft floor shadow that breathes with the float */}
        <motion.div
          aria-hidden
          className="absolute left-1/2 bottom-[13%] h-8 w-[min(340px,40vw)] -translate-x-1/2 rounded-[50%] bg-black/45 blur-2xl"
          animate={still ? undefined : { scaleX: [1, 0.9, 1], opacity: [0.55, 0.42, 0.55] }}
          transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
        />
        <motion.div className="relative h-[44%] md:h-[66%] -mt-[22%] md:mt-0" style={{ rotateX: tiltX, rotateY: tiltY, x: hoodieX, transformStyle: 'preserve-3d' }}>
          <motion.div
            className="h-full"
            animate={still ? undefined : { y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 6, ease: 'easeInOut' }}
          >
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={product.slug}
                custom={dir}
                className="relative h-full pointer-events-auto cursor-grab active:cursor-grabbing touch-pan-y"
                drag="x"
                dragSnapToOrigin
                dragElastic={0.35}
                onDragEnd={onDragEnd}
                style={{ x: dragX, rotateY: dragTurn }}
                variants={{
                  enter: (d) => ({ opacity: 0, rotateY: still ? 0 : d * 28, scale: 0.94, x: still ? 0 : d * 70, filter: 'blur(6px)' }),
                  center: { opacity: 1, rotateY: 0, scale: 1, x: 0, filter: 'blur(0px)' },
                  exit: (d) => ({ opacity: 0, rotateY: still ? 0 : d * -28, scale: 0.94, x: still ? 0 : d * -70, filter: 'blur(6px)' }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: still ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                <img
                  src={cutoutOf(product)}
                  alt={product.name}
                  draggable={false}
                  onError={(e) => {
                    // cut-out not ready yet (Cloudinary still processing): show the normal photo instead
                    const fallback = photoOf(product, 700)
                    if (fallback && e.currentTarget.src !== fallback) {
                      e.currentTarget.src = fallback
                      e.currentTarget.classList.add('rounded-2xl')
                    }
                  }}
                  className="h-full w-auto object-contain select-none drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]"
                />
                {/* sheen, clipped to the hoodie's own shape */}
                <motion.div
                  aria-hidden
                  className="absolute inset-0 pointer-events-none mix-blend-soft-light"
                  style={{
                    backgroundImage: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.55) 50%, transparent 65%)',
                    backgroundSize: '200% 100%',
                    backgroundPositionX: sheenX,
                    WebkitMaskImage: `url("${cutoutOf(product)}")`,
                    maskImage: `url("${cutoutOf(product)}")`,
                    WebkitMaskSize: 'contain',
                    maskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    maskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskPosition: 'center',
                  }}
                />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>

      {/* UI */}
      <div className="absolute inset-x-0 top-0 px-6 md:px-16 pt-24 md:pt-28 flex items-start justify-between pointer-events-none" style={{ zIndex: 4 }}>
        <div>
          <p className="section-label text-white/80">— The drop</p>
          <p className="font-mono text-[10px] tracking-widest uppercase text-white/60 mt-2">
            <span className="hidden md:inline">Move your mouse · drag to swipe</span>
            <span className="md:hidden">Swipe to browse</span>
          </p>
        </div>
        <p className="font-mono text-xs tracking-widest text-white/80 tabular-nums">
          {String(safeIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-6 md:px-16 pb-10 md:pb-14 flex items-end justify-between gap-6 pointer-events-none" style={{ zIndex: 4 }}>
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={product.slug}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: prefersReducedMotion() ? 0 : 0.35 }}
            >
              <p className="font-display text-3xl md:text-5xl tracking-wider uppercase text-white leading-none line-clamp-2">{product.name}</p>
              <p className="font-mono text-sm text-white/85 mt-2">{formatINR(product.price)}</p>
            </motion.div>
          </AnimatePresence>
          <Link to={`/product/${product.slug}`} className="btn-primary mt-5 inline-flex whitespace-nowrap pointer-events-auto">
            <span className="hidden sm:inline">View this hoodie</span>
            <span className="sm:hidden">View hoodie</span>
          </Link>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-3 pointer-events-auto">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => go(dir)}
                aria-label={dir < 0 ? 'Previous hoodie' : 'Next hoodie'}
                className="w-12 h-12 md:w-14 md:h-14 rounded-full border border-white/60 text-white flex items-center justify-center
                           hover:bg-white hover:text-black transition-colors duration-300 text-lg"
              >
                {dir < 0 ? '←' : '→'}
              </button>
            ))}
          </div>
        )}
      </div>

    </section>
  )
}
