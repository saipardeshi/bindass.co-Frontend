import { useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getWishlist, toggleWishlist } from '../api/wishlist'
import { normalizeProduct } from './useProducts'
import { useAuth } from './useAuth'

/**
 * The signed-in customer's saved hoodies. One shared query (every heart on the page reads the same cache);
 * a tap updates the heart at once and is undone if the server refuses.
 */
export function useWishlist() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const key = useMemo(() => ['wishlist', user?.id ?? user?.email], [user])

  const { data: products = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => ((await getWishlist()).data.data ?? []).map(normalizeProduct),
    enabled: !!user,
  })
  const ids = useMemo(() => new Set(products.map((p) => p._id)), [products])

  const toggle = useCallback(
    async (product) => {
      if (!user) {
        toast('Sign in to save hoodies to your wishlist')
        navigate(`/auth?redirect=${encodeURIComponent(location.pathname + location.search)}`)
        return
      }
      const id = product._id || product.id
      const before = queryClient.getQueryData(key) ?? []
      const adding = !before.some((p) => p._id === id)
      queryClient.setQueryData(key, adding ? [...before, normalizeProduct(product)] : before.filter((p) => p._id !== id))
      try {
        await toggleWishlist(id)
        toast.success(adding ? 'Saved to your wishlist' : 'Removed from your wishlist')
      } catch (err) {
        queryClient.setQueryData(key, before)
        toast.error(err?.response?.data?.message || 'Could not update your wishlist')
      } finally {
        queryClient.invalidateQueries({ queryKey: key })
      }
    },
    [user, key, queryClient, navigate, location.pathname, location.search],
  )

  const has = useCallback((product) => ids.has(product?._id || product?.id), [ids])

  return { products, ids, has, toggle, isLoading: !!user && isLoading }
}
