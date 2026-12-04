import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getAdminReviews, removeReview } from '../../api/admin'
import { Stars } from '../../components/ProductReviews'
import { card, dangerButton, errorText, muted, shortDate } from './ui'

export default function ReviewsTab() {
  const queryClient = useQueryClient()
  const { data: reviews = [], isLoading } = useQuery({ queryKey: ['admin', 'reviews'], queryFn: getAdminReviews })

  const remove = async (r) => {
    if (!window.confirm(`Remove the review by ${r.authorName}?`)) return
    try {
      await removeReview(r.id)
      toast.success('Review removed')
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] })
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  if (isLoading) return <p className={muted}>Loading…</p>
  if (reviews.length === 0) return <p className={muted}>No reviews yet.</p>

  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id} className={`${card} p-4 flex flex-wrap gap-4 items-start`}>
          <div className="min-w-0 flex-1">
            <p className="font-sans text-sm text-white">
              <Stars value={r.rating} /> <span className="ml-2">{r.authorName}</span>
              <span className="text-gray-500"> · {r.productName ?? 'deleted product'} · {shortDate(r.createdAt)}</span>
              {r.verifiedPurchase && <span className="text-green-400"> · verified buyer</span>}
            </p>
            {r.title && <p className="font-sans text-sm text-gray-200 mt-1">{r.title}</p>}
            <p className="font-sans text-sm text-gray-400 mt-1">{r.comment}</p>
          </div>
          <button type="button" className={dangerButton} onClick={() => remove(r)}>Remove</button>
        </li>
      ))}
    </ul>
  )
}
