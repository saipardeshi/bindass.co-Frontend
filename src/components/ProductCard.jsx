import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQueryClient } from '@tanstack/react-query'
import { prefetchProduct } from '../hooks/useProducts'
import { navigateWithMorph, morphName } from '../motion/viewTransition'
import { EASE } from '../motion/tokens'
import { useCart } from '../hooks/useCart'
import { formatINR } from '../utils/formatCurrency'
import TiltSurface from "./TiltSurface"
import { cardUrl, sectionUrl } from '../utils/cloudinaryHelpers'
import WishlistButton from './WishlistButton'

export default function ProductCard({ product, index = 0 }) {
  const [hovered, setHovered] = useState(false)
  const { addToCart } = useCart()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const imageRef = useRef(null)
  const warmed = useRef(false)

  const primaryImg = product.images?.[0] || 'placeholder'
  const hoverImg   = product.images?.[1] || product.images?.[0] || 'placeholder'

  // on hover / focus: fetch the product and its big photo, so opening it is instant and the photo can morph
  const warm = () => {
    if (warmed.current || !product.slug) return
    warmed.current = true
    prefetchProduct(queryClient, product.slug)
    if (product.images?.[0]) new Image().src = sectionUrl(product.images[0])
  }

  const open = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    warm()
    navigateWithMorph(navigate, `/product/${product.slug}`, imageRef.current, morphName(product.slug))
  }

  const handleQuickAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product, product.sizes?.[0] || 'M')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.8, delay: (index % 4) * 0.08, ease: EASE }}
    >
      <Link
        to={`/product/${product.slug}`}
        className="group block"
        onClick={open}
        onFocus={warm}
        onMouseEnter={() => { setHovered(true); warm() }}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Image container */}
        <TiltSurface ref={imageRef} max={6} className="relative aspect-[3/4] overflow-hidden bg-gray-900 shadow-[0_20px_60px_-25px_rgba(124,58,237,0.45)]">
          {/* Primary image */}
          <img
            src={cardUrl(primaryImg)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              hovered ? 'opacity-0 scale-[1.06]' : 'opacity-100 scale-100'
            }`}
          />
          {/* Hover image — only fetch once the card is hovered */}
          <img
            src={hovered ? cardUrl(hoverImg) : undefined}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              hovered ? 'opacity-100 scale-[1.03]' : 'opacity-0 scale-[1.1]'
            }`}
          />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.isNew && (
              <span className="bg-white text-black text-[9px] font-mono font-bold tracking-widest uppercase px-2.5 py-1">
                New
              </span>
            )}
            {product.isSoldOut && (
              <span className="bg-gray-800 text-gray-400 text-[9px] font-mono tracking-widest uppercase px-2.5 py-1">
                Sold Out
              </span>
            )}
            {product.discount > 0 && (
              <span className="bg-gray-900/90 text-accent text-[9px] font-mono tracking-widest uppercase px-2.5 py-1">
                -{product.discount}%
              </span>
            )}
          </div>

          <WishlistButton
            product={product}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm"
          />

          {/* Quick Add (appears on hover) */}
          {!product.isSoldOut && (
            <motion.button
              initial={{ y: 10, opacity: 0 }}
              animate={hovered ? { y: 0, opacity: 1 } : { y: 10, opacity: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              onClick={handleQuickAdd}
              className="absolute bottom-3 left-3 right-3 bg-white text-black text-[10px] font-mono font-bold tracking-widest uppercase py-3 hover:bg-accent transition-colors duration-300"
            >
              Quick Add — {product.sizes?.[0] || 'M'}
            </motion.button>
          )}
        </TiltSurface>

        {/* Info */}
        <div className="mt-4 flex justify-between items-start">
          <div>
            <h3 className="font-sans text-sm font-medium text-white group-hover:text-accent transition-colors duration-300 leading-tight">
              {product.name}
            </h3>
            <p className="font-mono text-[10px] text-gray-500 mt-1 uppercase tracking-widest">
              {product.category || 'Unisex Hoodie'}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm text-white">{formatINR(product.price)}</p>
            {product.originalPrice && (
              <p className="font-mono text-[10px] text-gray-600 line-through">
                {formatINR(product.originalPrice)}
              </p>
            )}
          </div>
        </div>

        {/* Size dots */}
        {product.sizes && (
          <div className="mt-2 flex gap-1.5">
            {product.sizes.map(s => (
              <span key={s} className="font-mono text-[9px] text-gray-600 tracking-wider uppercase">
                {s}
              </span>
            ))}
          </div>
        )}
      </Link>
    </motion.div>
  )
}