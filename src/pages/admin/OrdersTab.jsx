import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { getAllOrders, updateOrderStatus } from '../../api/admin'
import { formatINR } from '../../utils/formatCurrency'
import { downloadInvoice } from '../../utils/downloadInvoice'
import { button, card, dangerButton, errorText, field, muted, shortDate, shortId } from './ui'

const STATUSES = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const NEXT = { CONFIRMED: 'PROCESSING', PROCESSING: 'SHIPPED', SHIPPED: 'DELIVERED' }
// history notes the server writes when a human needs to act
const ATTENTION = /STOCK SHORTAGE|COUPON REUSED|Refund FAILED|NOT applied/i

function OrderCard({ order, onChanged }) {
  const [open, setOpen] = useState(false)
  const [tracking, setTracking] = useState('')
  const [carrier, setCarrier] = useState('')
  const [busy, setBusy] = useState(false)
  const next = NEXT[order.status]
  const flags = (order.statusHistory ?? []).filter((h) => h.note && ATTENTION.test(h.note))

  const change = async (status) => {
    if (status === 'CANCELLED' && !window.confirm(`Cancel order #${shortId(order.id)}?`)) return
    setBusy(true)
    try {
      await updateOrderStatus(order.id, {
        status,
        ...(status === 'SHIPPED' && tracking.trim() ? { trackingNumber: tracking.trim(), carrier: carrier.trim() } : {}),
      })
      toast.success(`Order ${status.toLowerCase()}`)
      onChanged()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={`${card} p-4`}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full flex flex-wrap items-center gap-x-6 gap-y-1 text-left">
        <span className="font-mono text-xs text-white">#{shortId(order.id)}</span>
        <span className="font-sans text-sm text-gray-300">{order.shippingAddress?.name}, {order.shippingAddress?.city}</span>
        <span className="font-sans text-xs text-gray-500">{shortDate(order.createdAt)}</span>
        <span className="font-mono text-[10px] tracking-widest uppercase text-accent">{order.status}</span>
        <span className="font-mono text-[10px] tracking-widest uppercase text-gray-500">
          {order.paymentMethod === 'cod' ? 'COD' : 'Online'} · {order.paymentStatus}
        </span>
        {flags.length > 0 && (
          <span className="font-mono text-[10px] tracking-widest uppercase text-red-400 border border-red-500/40 px-2">Needs attention</span>
        )}
        <span className="ml-auto font-mono text-sm text-white">{formatINR(order.totalAmount)}</span>
      </button>

      {open && (
        <div className="grid md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/5 font-sans text-sm text-gray-400">
          <div>
            {order.items?.map((i) => (
              <p key={`${i.productId}-${i.size}`}>{i.name} · {i.size} × {i.quantity} · {formatINR(i.price)}</p>
            ))}
            {order.discount > 0 && <p className="text-accent">{order.couponCode}: −{formatINR(order.discount)}</p>}
            <p className="mt-3 text-gray-300">
              {order.shippingAddress?.line1}, {order.shippingAddress?.line2 ? `${order.shippingAddress.line2}, ` : ''}
              {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}
            </p>
            <p>{order.shippingAddress?.phone}</p>
            {['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status) && (
              <button
                type="button"
                className={`${button} mt-3`}
                onClick={() => downloadInvoice(order.id).catch((err) => toast.error(err.message))}
              >
                Invoice PDF
              </button>
            )}
          </div>
          <ol className="space-y-1 text-xs">
            {order.statusHistory?.map((h, i) => (
              <li key={i} className={ATTENTION.test(h.note ?? '') ? 'text-red-400' : ''}>
                {shortDate(h.updatedAt)} · {h.status} · {h.note}
              </li>
            ))}
          </ol>
        </div>
      )}

      {(next || order.status === 'PENDING') && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {next === 'SHIPPED' && (
            <>
              <input className={`${field} !w-40`} placeholder="Courier" aria-label="Courier" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
              <input className={`${field} !w-48`} placeholder="Tracking number" aria-label="Tracking number" value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </>
          )}
          {next && (
            <button type="button" className={button} disabled={busy} onClick={() => change(next)}>
              Mark {next.toLowerCase()}
            </button>
          )}
          {['PENDING', 'CONFIRMED'].includes(order.status) && (
            <button type="button" className={dangerButton} disabled={busy} onClick={() => change('CANCELLED')}>
              Cancel
            </button>
          )}
        </div>
      )}
    </li>
  )
}

export default function OrdersTab() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'orders', status, page],
    queryFn: () => getAllOrders({ page, size: 20, ...(status ? { status } : {}) }),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] })

  return (
    <div>
      <select
        className={`${field} !w-56 mb-4`}
        aria-label="Filter by status"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value)
          setPage(0)
        }}
      >
        {STATUSES.map((s) => <option key={s} value={s}>{s || 'All statuses'}</option>)}
      </select>

      {isLoading && <p className={muted}>Loading…</p>}
      {isError && <p className={muted}>Could not load orders.</p>}
      {data?.content.length === 0 && <p className={muted}>No orders here.</p>}

      <ul className="space-y-3">
        {data?.content.map((o) => <OrderCard key={o.id} order={o} onChanged={refresh} />)}
      </ul>

      {data && data.totalPages > 1 && (
        <div className="flex items-center gap-3 mt-4">
          <button type="button" className={button} disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</button>
          <span className={muted}>Page {page + 1} of {data.totalPages}</span>
          <button type="button" className={button} disabled={data.last} onClick={() => setPage(page + 1)}>Older</button>
        </div>
      )}
    </div>
  )
}
