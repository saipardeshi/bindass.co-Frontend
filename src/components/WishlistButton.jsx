import { useWishlist } from '../hooks/useWishlist'

/** Heart toggle. Safe inside a product link: it never triggers the link. */
export default function WishlistButton({ product, className = '', size = 18 }) {
  const { has, toggle } = useWishlist()
  const saved = has(product)

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggle(product)
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
      className={`flex items-center justify-center transition-colors duration-200 ${
        saved ? 'text-rose-400' : 'text-white/80 hover:text-white'
      } ${className}`}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.7z" />
      </svg>
    </button>
  )
}
