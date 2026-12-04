import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatINR } from '../utils/formatCurrency'
import { useAuth } from '../hooks/useAuth'

/** The promo box. `coupon` comes from useCoupon(). */
export default function PromoCode({ coupon }) {
  const { user } = useAuth()
  const [value, setValue] = useState('')

  if (coupon.quote) {
    return (
      <div className="flex items-center justify-between gap-3 border border-accent/40 bg-accent/5 px-4 py-3 mb-6">
        <div>
          <p className="font-mono text-[11px] tracking-widest uppercase text-accent">{coupon.quote.code} applied</p>
          <p className="font-sans text-xs text-gray-400 mt-1">
            {coupon.quote.label}: you save {formatINR(coupon.quote.discount)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setValue('')
            coupon.remove()
          }}
          className="font-mono text-[10px] tracking-widest uppercase text-gray-400 hover:text-white"
        >
          Remove
        </button>
      </div>
    )
  }

  return (
    <div className="mb-6">
      <form
        className="flex gap-0"
        onSubmit={(e) => {
          e.preventDefault()
          coupon.apply(value)
        }}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Promo code"
          aria-label="Promo code"
          maxLength={30}
          className="flex-1 min-w-0 bg-gray-900 border border-white/10 text-white font-mono text-[10px] tracking-widest uppercase px-4 py-3 placeholder-gray-700 focus:outline-none focus:border-white/20"
        />
        <button
          type="submit"
          disabled={!value.trim() || coupon.checking}
          className="bg-gray-800 text-white font-mono text-[9px] tracking-widest uppercase px-5 hover:bg-gray-700 transition-colors border border-white/10 border-l-0 disabled:opacity-50"
        >
          {coupon.checking ? '…' : 'Apply'}
        </button>
      </form>
      {coupon.code && !user && (
        <p className="font-sans text-xs text-amber-400 mt-2">
          <Link to="/auth?redirect=/cart" className="underline">Sign in</Link> to use {coupon.code}.
        </p>
      )}
      {coupon.error && <p role="alert" className="font-sans text-xs text-red-400 mt-2">{coupon.error}</p>}
    </div>
  )
}
