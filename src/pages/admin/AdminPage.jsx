import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Overview from './Overview'
import OrdersTab from './OrdersTab'
import ProductsTab from './ProductsTab'
import CouponsTab from './CouponsTab'
import ReviewsTab from './ReviewsTab'

const TABS = [
  { id: 'overview', title: 'Overview', Panel: Overview },
  { id: 'orders', title: 'Orders', Panel: OrdersTab },
  { id: 'products', title: 'Products', Panel: ProductsTab },
  { id: 'coupons', title: 'Coupons', Panel: CouponsTab },
  { id: 'reviews', title: 'Reviews', Panel: ReviewsTab },
]

export default function AdminPage() {
  const { user, loading } = useAuth()
  const [tab, setTab] = useState('overview')

  if (loading) return <div className="min-h-screen" />
  if (!user) return <Navigate to="/auth?redirect=/admin" replace />
  // convenience only: the server refuses every admin request from non-admins regardless
  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen pt-32 px-6 text-center">
        <p className="font-display text-4xl tracking-wider uppercase text-white mb-4">Admins only</p>
        <p className="font-sans text-sm text-gray-500 mb-8">This page is for store administrators.</p>
        <Link to="/" className="btn-outline">Back to the shop</Link>
      </div>
    )
  }

  const { Panel } = TABS.find((t) => t.id === tab)

  return (
    <div className="min-h-screen pt-16">
      <div className="max-w-screen-xl mx-auto px-4 md:px-10 py-12">
        <p className="section-label text-silver mb-2">Your store</p>
        <h1 className="font-display text-5xl tracking-wider uppercase text-white mb-8">Admin</h1>

        <div role="tablist" aria-label="Admin sections" className="flex gap-1 overflow-x-auto border-b border-white/10 mb-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`font-mono text-[11px] tracking-widest uppercase px-4 py-3 whitespace-nowrap border-b-2 -mb-px transition-colors ${
                tab === t.id ? 'border-white text-white' : 'border-transparent text-gray-500 hover:text-gray-200'
              }`}
            >
              {t.title}
            </button>
          ))}
        </div>

        <Panel />
      </div>
    </div>
  )
}
