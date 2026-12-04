import { useQuery } from '@tanstack/react-query'
import { getDashboard, getRevenueChart } from '../../api/admin'
import { formatINR } from '../../utils/formatCurrency'
import { card, muted, shortDate, shortId } from './ui'

export default function Overview() {
  const { data: stats, isLoading, isError } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: getDashboard })
  const { data: months = [] } = useQuery({ queryKey: ['admin', 'revenue'], queryFn: getRevenueChart })

  if (isLoading) return <p className={muted}>Loading…</p>
  if (isError || !stats) return <p className={muted}>Could not load the dashboard.</p>

  const tiles = [
    ['Revenue received', formatINR(stats.totalRevenue)],
    ['Orders', stats.totalOrders],
    ['Awaiting payment', stats.pendingOrders],
    ['Customers', stats.totalUsers],
    ['Products', stats.totalProducts],
  ]
  const peak = Math.max(1, ...months.map((m) => m.revenue))

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {tiles.map(([name, value]) => (
          <div key={name} className={`${card} p-4`}>
            <p className="font-mono text-[10px] tracking-widest uppercase text-gray-500 mb-2">{name}</p>
            <p className="font-display text-3xl tracking-wider text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className={`${card} p-5`}>
        <p className="font-mono text-[10px] tracking-widest uppercase text-gray-500 mb-5">Revenue received by month</p>
        {months.length === 0 ? (
          <p className={muted}>No paid orders yet.</p>
        ) : (
          <ul className="space-y-3">
            {months.map((m) => (
              <li key={m.month} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3">
                <span className="font-mono text-[11px] text-gray-400">{m.month}</span>
                <span className="h-3 bg-white/5">
                  <span className="block h-full bg-accent" style={{ width: `${(m.revenue / peak) * 100}%` }} />
                </span>
                <span className="font-mono text-[11px] text-white tabular-nums">
                  {formatINR(m.revenue)} · {m.orders}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className={`${card} p-5`}>
          <p className="font-mono text-[10px] tracking-widest uppercase text-gray-500 mb-4">Latest orders</p>
          <ul className="divide-y divide-white/5">
            {stats.recentOrders.map((o) => (
              <li key={o.id} className="flex justify-between gap-3 py-2 font-sans text-sm">
                <span className="text-gray-300">#{shortId(o.id)} · {o.shippingAddress?.name}</span>
                <span className="text-gray-500 whitespace-nowrap">{shortDate(o.createdAt)} · {o.status}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={`${card} p-5`}>
          <p className="font-mono text-[10px] tracking-widest uppercase text-gray-500 mb-4">Best sellers</p>
          <ul className="divide-y divide-white/5">
            {stats.topProducts.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-2 font-sans text-sm">
                <span className="text-gray-300">{p.name}</span>
                <span className="text-gray-500 whitespace-nowrap">{p.totalSold} sold</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
