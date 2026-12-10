import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useCart } from '../hooks/useCart'
import { formatINR } from '../utils/formatCurrency'
import { thumbUrl } from '../utils/cloudinaryHelpers'
import { getLenis } from '../motion/lenisInstance'
import { EASE } from '../motion/tokens'

/* The bag slides in from the right when something is added (or the bag icon is clicked),
   so shoppers can keep browsing or go straight to checkout. */
export default function CartDrawer() {
  const { items, drawerOpen, closeCart, updateQuantity, removeFromCart, cartTotal, cartCount } = useCart()
  const { pathname } = useLocation()

  // close when the page changes
  useEffect(() => { closeCart() }, [pathname, closeCart])

  // lock the page behind it; Esc closes
  useEffect(() => {
    if (!drawerOpen) return
    const lenis = getLenis()
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') closeCart() }
    window.addEventListener('keydown', onKey)
    return () => {
      lenis?.start()
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [drawerOpen, closeCart])

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-[70]">
          <motion.button
            type="button"
            aria-label="Close bag"
            onClick={closeCart}
            className="absolute inset-0 w-full h-full bg-black/60 backdrop-blur-[2px] cursor-default"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            data-lenis-prevent
            className="absolute right-0 top-0 h-full w-full max-w-md bg-[#0b0b0d] border-l border-white/10 shadow-[-40px_0_80px_-20px_rgba(0,0,0,0.7)] flex flex-col"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
              <p className="section-label text-white">Your bag ({cartCount})</p>
              <button type="button" onClick={closeCart} className="text-gray-400 hover:text-white transition-colors text-xl leading-none" aria-label="Close bag">×</button>
            </div>

            <div className="flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-6 text-center">
                  <p className="font-sans text-sm text-gray-400">Your bag is empty.</p>
                  <Link to="/shop" onClick={closeCart} className="btn-outline">Shop hoodies</Link>
                </div>
              ) : (
                <ul>
                  <AnimatePresence initial={false}>
                    {items.map((item, i) => (
                      <motion.li
                        key={`${item._id}-${item.size}`}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.06, duration: 0.6, ease: EASE } }}
                        exit={{ opacity: 0, height: 0, transition: { duration: 0.35, ease: EASE } }}
                        className="flex gap-4 py-5 border-b border-white/5 overflow-hidden"
                      >
                        <div className="w-20 aspect-[3/4] bg-gray-900 shrink-0 overflow-hidden">
                          <img src={thumbUrl(item.images?.[0] || 'placeholder')} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col">
                          <p className="font-sans text-sm text-white truncate">{item.name}</p>
                          <p className="font-mono text-[10px] text-gray-500 uppercase tracking-widest mt-1">Size {item.size}</p>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center border border-white/10">
                              <button type="button" aria-label="One less" onClick={() => updateQuantity(item._id, item.size, item.quantity - 1)} className="w-7 h-7 text-gray-400 hover:text-white transition-colors">−</button>
                              <span className="w-7 text-center font-mono text-xs text-white">{item.quantity}</span>
                              <button type="button" aria-label="One more" onClick={() => updateQuantity(item._id, item.size, item.quantity + 1)} className="w-7 h-7 text-gray-400 hover:text-white transition-colors">+</button>
                            </div>
                            <div className="text-right">
                              <p className="font-mono text-sm text-white">{formatINR(item.price * item.quantity)}</p>
                              <button type="button" onClick={() => removeFromCart(item._id, item.size)} className="font-mono text-[10px] text-gray-500 hover:text-white uppercase tracking-widest transition-colors">Remove</button>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="px-6 py-6 border-t border-white/5 space-y-4">
                <div className="flex justify-between font-sans text-sm">
                  <span className="text-gray-400">Subtotal</span>
                  <span className="font-mono text-white">{formatINR(cartTotal)}</span>
                </div>
                <p className="font-mono text-[10px] text-gray-500 uppercase tracking-widest">Shipping and offers at checkout</p>
                <Link to="/checkout" onClick={closeCart} className="btn-primary w-full text-center block">Checkout</Link>
                <Link to="/cart" onClick={closeCart} className="btn-outline w-full text-center block">View bag</Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
