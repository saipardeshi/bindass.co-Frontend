import { useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { validateCoupon } from '../api/shop'
import { useAuth } from './useAuth'
import { useCart } from './useCart'

const KEY = 'bindass_coupon'

/**
 * The promo code the shopper entered (remembered between cart and checkout) and what the SERVER says
 * it is worth for the current cart. The browser never calculates a discount itself.
 */
export function useCoupon() {
  const { user } = useAuth()
  const { items } = useCart()
  const [code, setCode] = useState(() => localStorage.getItem(KEY) || '')
  const lines = items.map((i) => ({ productId: i._id || i.id, size: i.size, quantity: i.quantity }))
  const active = !!code && !!user && lines.length > 0

  const query = useQuery({
    queryKey: ['coupon', code, user?.id, lines],
    queryFn: async () => (await validateCoupon(code, lines)).data.data,
    enabled: active,
    retry: false, // "invalid code" is an answer, not a failure to retry
    staleTime: 0,
  })

  const apply = useCallback((value) => {
    const next = value.trim().toUpperCase()
    if (!next) return
    localStorage.setItem(KEY, next)
    setCode(next)
  }, [])

  const remove = useCallback(() => {
    localStorage.removeItem(KEY)
    setCode('')
  }, [])

  return {
    code,
    quote: active && !query.isError ? query.data ?? null : null,
    error: active && query.isError ? query.error?.response?.data?.message || 'Could not check that code' : null,
    checking: active && query.isFetching,
    apply,
    remove,
  }
}
