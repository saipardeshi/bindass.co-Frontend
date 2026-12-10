import TiltSurface from '../components/TiltSurface'
import ProductReviews from '../components/ProductReviews'
import WishlistButton from '../components/WishlistButton'
import AnimatedHeading from '../components/AnimatedHeading'
import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useProduct } from '../hooks/useProducts'
import { useCart } from '../hooks/useCart'
import { formatINR } from '../utils/formatCurrency'
import { cardUrl, sectionUrl } from '../utils/cloudinaryHelpers'
import { ProductCardSkeleton } from '../components/SkeletonLoader'
import { morphName } from '../motion/viewTransition'
import { EASE } from '../motion/tokens'
import toast from 'react-hot-toast'

export default function ProductPage() {
  const { slug } = useParams()
  const { data: product, isLoading, isError, error, refetch } = useProduct(slug)
  const { addToCart } = useCart()

  const [selectedSize, setSelectedSize] = useState(null)
  const [activeImg, setActiveImg] = useState(0)
  const [activeTab, setActiveTab] = useState('details')
  const [sizeError, setSizeError] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const navigate = useNavigate()

  const handleBuyNow = () => {
    if (!selectedSize) {
      setSizeError(true)
      toast.error('Please select a size')
      return
    }
    setSizeError(false)
    addToCart(product, selectedSize, { openDrawer: false })
    navigate('/checkout')
  }

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(true)
      toast.error('Please select a size')
      return
    }
    setSizeError(false)
    addToCart(product, selectedSize)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pt-16 px-6 md:px-16 max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16 py-10">
        <ProductCardSkeleton />
        <div className="space-y-6 pt-10">
          {Array.from({length: 6}).map((_, i) => (
            <div key={i} className="h-4 bg-gray-800 rounded animate-pulse" style={{width: `${80 - i*8}%`}} />
          ))}
        </div>
      </div>
    )
  }

  if (isError || !product) {
    const notFound = error?.response?.status === 404
    return (
      <div className="min-h-screen pt-16 flex flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="section-label text-silver">{notFound ? '404' : 'Something went wrong'}</p>
        <h1 className="font-display text-5xl md:text-6xl tracking-wider uppercase text-white">
          {notFound ? 'Product not found' : "Couldn't load this product"}
        </h1>
        <p className="font-sans text-sm text-gray-400 max-w-md">
          {notFound
            ? 'This product may have been removed or the link is wrong.'
            : 'Please check your connection and try again.'}
        </p>
        <div className="flex gap-4">
          {!notFound && (
            <button onClick={() => refetch()} className="btn-outline">Try again</button>
          )}
          <Link to="/shop" className="btn-primary">Back to shop</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-16">
      {/* Breadcrumb */}
      <div className="px-6 md:px-16 py-6 border-b border-white/5 max-w-screen-xl mx-auto">
        <p className="font-mono text-[10px] text-gray-600 tracking-widest uppercase">
          <Link to="/" className="hover:text-gray-400 transition-colors">Home</Link>
          <span className="mx-3">›</span>
          <Link to="/shop" className="hover:text-gray-400 transition-colors">Shop</Link>
          <span className="mx-3">›</span>
          <span className="text-gray-400">{product.name}</span>
        </p>
      </div>

      <div className="max-w-screen-xl mx-auto px-6 md:px-16 py-12 grid md:grid-cols-2 gap-10 lg:gap-20">
        {/* Images */}
        <div className="flex flex-col md:flex-row gap-4">
          {/* Thumbnail strip */}
          <div className="hidden md:flex flex-col gap-3 w-20 shrink-0">
            {(product.images ?? []).map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`aspect-square overflow-hidden border transition-all duration-300 ${
                  activeImg === i ? 'border-white/50' : 'border-transparent opacity-50 hover:opacity-80'
                }`}
              >
                <img src={cardUrl(img)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          {/* Main image wrapper */}
          <div className="flex-1">
            <TiltSurface
              max={4}
              className="relative aspect-[3/4] overflow-hidden bg-gray-900 shadow-[0_30px_80px_-30px_rgba(124,58,237,0.5)]"
              style={{ viewTransitionName: morphName(product.slug) }}
            >
              {/* photos cross-dissolve: the new one settles from a slight zoom while the old one fades */}
              <AnimatePresence initial={false}>
                <motion.img
                  key={activeImg}
                  src={sectionUrl(product.images[activeImg])}
                  alt={product.name}
                  initial={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: EASE }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-1.5">
                {product.isNew && (
                  <span className="bg-white text-black text-[9px] font-mono font-bold tracking-widest uppercase px-3 py-1.5">
                    New
                  </span>
                )}
                {product.discount > 0 && (
                  <span className="bg-gray-900 text-accent text-[9px] font-mono tracking-widest uppercase px-3 py-1.5">
                    -{product.discount}%
                  </span>
                )}
              </div>
            </TiltSurface>

            {/* Horizontal thumbnails for mobile */}
            <div className="flex md:hidden gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none">
              {(product.images ?? []).map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`w-14 h-14 shrink-0 overflow-hidden border transition-all duration-300 ${
                    activeImg === i ? 'border-white/50' : 'border-transparent opacity-50'
                  }`}
                >
                  <img src={cardUrl(img)} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Product Info */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="flex flex-col"
        >
          <p className="section-label text-silver mb-3">{product.category}</p>
          <AnimatedHeading className="font-display text-4xl md:text-5xl lg:text-6xl tracking-wider uppercase text-white leading-tight mb-6">{product.name}</AnimatedHeading>

          {/* Price */}
          <div className="flex items-center gap-4 mb-8">
            <span className="font-mono text-2xl text-white">{formatINR(product.price)}</span>
            {product.originalPrice && (
              <span className="font-mono text-lg text-gray-600 line-through">{formatINR(product.originalPrice)}</span>
            )}
            {product.discount > 0 && product.originalPrice > product.price && (
              <span className="bg-gray-800 text-accent font-mono text-xs tracking-widest uppercase px-3 py-1">
                Save {formatINR(product.originalPrice - product.price)}
              </span>
            )}
            <WishlistButton product={product} size={22} className="ml-auto w-11 h-11 border border-white/15 hover:border-white/40" />
          </div>

          <p className="font-sans text-sm text-gray-400 leading-loose mb-8">
            {product.description}
          </p>

          {/* Size Selector */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <p className="font-mono text-[10px] tracking-widest uppercase text-silver">
                Size {selectedSize && <span className="text-white">— {selectedSize}</span>}
              </p>
              <button
                onClick={() => setSizeGuideOpen(true)}
                className="font-mono text-[10px] tracking-widest uppercase text-gray-600 hover:text-gray-300 border-b border-gray-800 hover:border-gray-600 transition-all"
              >
                Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(product.sizes ?? []).map(s => {
                const outOfStock = (product.stock?.[s] ?? 0) <= 0
                return (
                <button
                  key={s}
                  disabled={outOfStock}
                  title={outOfStock ? 'Out of stock' : undefined}
                  onClick={() => { setSelectedSize(s); setSizeError(false) }}
                  className={`min-w-[44px] h-11 px-3 font-mono text-xs border transition-all duration-200 ${
                    outOfStock
                      ? 'border-white/5 text-gray-700 line-through cursor-not-allowed'
                      : selectedSize === s
                      ? 'bg-white text-black border-white'
                      : sizeError
                      ? 'border-red-900/50 text-gray-500 hover:border-white/20 hover:text-gray-300'
                      : 'border-white/10 text-gray-400 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {s}
                </button>
                )
              })}
            </div>
            {sizeError && (
              <p className="font-mono text-[10px] text-red-500 tracking-wider mt-2 uppercase">
                Please select a size
              </p>
            )}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col gap-3 mb-10">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleAddToCart}
              disabled={product.isSoldOut}
              className="btn-primary w-full text-center text-sm py-4 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {product.isSoldOut ? 'Sold Out' : 'Add to Cart'}
            </motion.button>
            <button
              onClick={handleBuyNow}
              disabled={product.isSoldOut}
              className="btn-outline w-full text-center text-sm py-4 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Buy Now
            </button>
          </div>

          {/* Tabs */}
          <div className="border-t border-white/5 pt-8">
            <div className="flex gap-8 mb-6">
              {['details', 'care', 'shipping'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`font-mono text-[10px] tracking-widest uppercase pb-2 border-b transition-all duration-200 ${
                    activeTab === tab
                      ? 'text-white border-white'
                      : 'text-gray-600 border-transparent hover:text-gray-400'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                {activeTab === 'details' && (
                  <ul className="space-y-2">
                    {(product.details ?? []).map((d, i) => (
                      <li key={i} className="flex items-center gap-3 font-sans text-sm text-gray-400">
                        <span className="w-1 h-1 bg-accent rounded-full shrink-0" />
                        {d}
                      </li>
                    ))}
                  </ul>
                )}
                {activeTab === 'care' && (
                  <ul className="space-y-2">
                    {(product.care ?? []).map((c, i) => (
                      <li key={i} className="flex items-center gap-3 font-sans text-sm text-gray-400">
                        <span className="w-1 h-1 bg-silver rounded-full shrink-0" />
                        {c}
                      </li>
                    ))}
                  </ul>
                )}
                {activeTab === 'shipping' && (
                  <div className="space-y-4 font-sans text-sm text-gray-400">
                    <p>🚚 Free shipping on orders above ₹1299</p>
                    <p>📦 Dispatched within 2-3 business days</p>
                    <p>🔄 Easy 7-day returns on unworn items</p>
                    <p>🇮🇳 Delivering across India</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <ProductReviews key={product._id} productId={product._id} />

      {/* Size Guide Modal */}
      <AnimatePresence>
        {sizeGuideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-6"
            onClick={() => setSizeGuideOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-white/10 p-8 max-w-lg w-full relative"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setSizeGuideOpen(false)}
                className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors text-2xl font-light"
              >
                ×
              </button>
              <h3 className="font-display text-2xl tracking-wider uppercase text-white mb-6">SIZE GUIDE</h3>
              <p className="font-sans text-xs text-gray-400 mb-6 leading-relaxed">
                All our hoodies are cut in a signature boxy, oversized fit. If you prefer a standard fit, we recommend ordering one size down.
              </p>
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400">
                    <th className="py-2">Size</th>
                    <th className="py-2">Chest (in)</th>
                    <th className="py-2">Length (cm)</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  <tr className="border-b border-white/5"><td className="py-2">XS</td><td className="py-2">42</td><td className="py-2">66</td></tr>
                  <tr className="border-b border-white/5"><td className="py-2">S</td><td className="py-2">44</td><td className="py-2">68</td></tr>
                  <tr className="border-b border-white/5"><td className="py-2">M</td><td className="py-2">46</td><td className="py-2">70</td></tr>
                  <tr className="border-b border-white/5"><td className="py-2">L</td><td className="py-2">48</td><td className="py-2">72</td></tr>
                  <tr className="border-b border-white/5"><td className="py-2">XL</td><td className="py-2">50</td><td className="py-2">74</td></tr>
                  <tr className="border-b border-white/5"><td className="py-2">XXL</td><td className="py-2">52</td><td className="py-2">76</td></tr>
                </tbody>
              </table>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}