import { Link, Navigate } from 'react-router-dom'
import AnimatedHeading from '../components/AnimatedHeading'
import ProductCard from '../components/ProductCard'
import { ProductCardSkeleton } from '../components/SkeletonLoader'
import { useAuth } from '../hooks/useAuth'
import { useWishlist } from '../hooks/useWishlist'

export default function WishlistPage() {
  const { user, loading } = useAuth()
  const { products, isLoading } = useWishlist()

  if (loading) return <div className="min-h-screen" />
  if (!user) return <Navigate to="/auth?redirect=/wishlist" replace />

  return (
    <div className="min-h-screen pt-16">
      <div className="max-w-screen-xl mx-auto px-6 md:px-16 py-16">
        <p className="section-label text-silver mb-2">Saved for later</p>
        <AnimatedHeading className="font-display text-6xl tracking-wider uppercase text-white mb-12">WISHLIST</AnimatedHeading>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-24 border border-white/5 bg-gray-950/20">
            <p className="font-display text-5xl text-gray-800 mb-4">NOTHING SAVED</p>
            <p className="font-sans text-sm text-gray-500 mb-8">Tap the heart on any hoodie to keep it here.</p>
            <Link to="/shop" className="btn-primary">Browse hoodies</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {products.map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}
          </div>
        )}
      </div>
    </div>
  )
}
