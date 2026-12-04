import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { createReview, deleteReview, getReviews, getReviewStatus } from '../api/shop'
import { useAuth } from '../hooks/useAuth'

export const Stars = ({ value, className = 'text-sm' }) => (
  <span className={`text-accent tracking-widest ${className}`} role="img" aria-label={`${value} out of 5 stars`}>
    {'★'.repeat(Math.round(value))}
    <span className="text-gray-700">{'★'.repeat(5 - Math.round(value))}</span>
  </span>
)

const when = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

const field =
  'w-full bg-gray-900 border border-white/10 text-white font-sans text-sm px-4 py-3 focus:outline-none focus:border-white/30'

export default function ProductReviews({ productId }) {
  const { user } = useAuth()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  const { data: reviews = [], isError } = useQuery({
    queryKey: ['reviews', productId],
    queryFn: async () => (await getReviews(productId)).data.data,
  })
  const { data: me } = useQuery({
    queryKey: ['reviews', productId, 'me', user?.id ?? 'guest'],
    queryFn: async () => (await getReviewStatus(productId)).data.data,
  })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['reviews'] })
    queryClient.invalidateQueries({ queryKey: ['product'] }) // average rating
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await createReview(productId, { rating, title: title.trim(), comment: comment.trim() })
      setTitle('')
      setComment('')
      toast.success('Thanks for your review!')
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save your review')
    } finally {
      setBusy(false)
    }
  }

  const removeMine = async () => {
    if (!window.confirm('Delete your review?')) return
    try {
      await deleteReview(me.reviewId)
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not delete the review')
    }
  }

  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0

  return (
    <section className="max-w-screen-xl mx-auto px-6 md:px-16 py-16 border-t border-white/5" aria-label="Customer reviews">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <h2 className="font-display text-4xl md:text-5xl tracking-wider uppercase text-white">Reviews</h2>
        {reviews.length > 0 && (
          <p className="flex items-center gap-3 font-mono text-xs text-gray-400">
            <Stars value={average} />
            {average.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          {isError && <p className="font-sans text-sm text-gray-500">Reviews could not be loaded.</p>}
          {!isError && reviews.length === 0 && (
            <p className="font-sans text-sm text-gray-500">No reviews yet. Be the first to say how it fits.</p>
          )}
          {reviews.map((r) => (
            <article key={r.id} className="border-b border-white/5 pb-6">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <Stars value={r.rating} />
                <span className="font-sans text-sm text-white">{r.authorName || 'Customer'}</span>
                {r.verifiedPurchase && (
                  <span className="font-mono text-[9px] tracking-widest uppercase text-green-400 border border-green-500/30 px-2 py-0.5">
                    Verified buyer
                  </span>
                )}
                <span className="font-mono text-[10px] text-gray-600 ml-auto">{when(r.createdAt)}</span>
              </div>
              {r.title && <h3 className="font-sans text-sm font-medium text-white mb-1">{r.title}</h3>}
              {r.comment && <p className="font-sans text-sm text-gray-400 leading-relaxed">{r.comment}</p>}
              {me?.reviewId === r.id && (
                <button type="button" onClick={removeMine} className="font-mono text-[10px] tracking-widest uppercase text-red-400 hover:text-red-300 mt-3">
                  Delete my review
                </button>
              )}
            </article>
          ))}
        </div>

        <div className="border border-white/5 bg-gray-950/40 p-6 h-fit">
          {!user ? (
            <p className="font-sans text-sm text-gray-400">
              <Link to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} className="underline text-white">Sign in</Link>{' '}
              to write a review.
            </p>
          ) : me?.reviewId ? (
            <p className="font-sans text-sm text-gray-400">You have reviewed this hoodie. Thank you!</p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="font-mono text-[10px] tracking-widest uppercase text-silver">Write a review</p>
              <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n === 1 ? '' : 's'}`}
                    onClick={() => setRating(n)}
                    className={`text-2xl leading-none ${n <= rating ? 'text-accent' : 'text-gray-700'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Title (optional)" aria-label="Review title" />
              <textarea className={`${field} min-h-[110px]`} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} required placeholder="How is the fit and fabric?" aria-label="Your review" />
              <button type="submit" disabled={busy || !comment.trim()} className="btn-primary w-full disabled:opacity-50">
                {busy ? 'Saving…' : 'Submit review'}
              </button>
              {me && !me.purchased && (
                <p className="font-sans text-xs text-gray-600">The “Verified buyer” badge appears once you have bought this hoodie.</p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
