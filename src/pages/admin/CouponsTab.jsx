import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { createCoupon, getCoupons, setCouponActive } from '../../api/admin'
import { button, card, errorText, field, label, muted } from './ui'

const EMPTY = { code: '', type: 'PERCENT', value: '', minSubtotal: '', usageLimit: '', firstOrderOnly: false, oncePerUser: true }

export default function CouponsTab() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const { data: coupons = [], isLoading } = useQuery({ queryKey: ['admin', 'coupons'], queryFn: getCoupons })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] })
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const create = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await createCoupon({
        code: form.code,
        type: form.type,
        value: Number(form.value),
        minSubtotal: form.minSubtotal ? Number(form.minSubtotal) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        firstOrderOnly: form.firstOrderOnly,
        oncePerUser: form.oncePerUser,
      })
      toast.success('Coupon created')
      setForm(EMPTY)
      refresh()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (c) => {
    try {
      await setCouponActive(c.code, !c.active)
      refresh()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className={`${card} p-5 space-y-4`}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <label>
            <span className={label}>Code</span>
            <input className={`${field} uppercase`} required maxLength={20} value={form.code} onChange={(e) => set('code', e.target.value)} />
          </label>
          <label>
            <span className={label}>Type</span>
            <select className={field} value={form.type} onChange={(e) => set('type', e.target.value)}>
              <option value="PERCENT">Percent off</option>
              <option value="FLAT">₹ off</option>
            </select>
          </label>
          <label>
            <span className={label}>{form.type === 'PERCENT' ? 'Percent' : 'Rupees'}</span>
            <input className={field} type="number" min="1" required value={form.value} onChange={(e) => set('value', e.target.value)} />
          </label>
          <label>
            <span className={label}>Min order ₹</span>
            <input className={field} type="number" min="0" value={form.minSubtotal} onChange={(e) => set('minSubtotal', e.target.value)} />
          </label>
          <label>
            <span className={label}>Total uses</span>
            <input className={field} type="number" min="1" placeholder="unlimited" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} />
          </label>
        </div>
        <div className="flex flex-wrap gap-5 font-sans text-sm text-gray-300">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-white" checked={form.firstOrderOnly} onChange={(e) => set('firstOrderOnly', e.target.checked)} />
            First order only
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-white" checked={form.oncePerUser || form.firstOrderOnly} disabled={form.firstOrderOnly} onChange={(e) => set('oncePerUser', e.target.checked)} />
            Once per customer
          </label>
        </div>
        <button type="submit" className={button} disabled={busy}>Create coupon</button>
      </form>

      {isLoading && <p className={muted}>Loading…</p>}
      <ul className="space-y-2">
        {coupons.map((c) => (
          <li key={c.code} className={`${card} p-4 flex flex-wrap items-center gap-4`}>
            <span className={`font-mono text-sm ${c.active ? 'text-white' : 'text-gray-600 line-through'}`}>{c.code}</span>
            <span className="font-sans text-sm text-gray-400">
              {c.type === 'PERCENT' ? `${c.value}% off` : `₹${c.value} off`}
              {c.firstOrderOnly ? ' · first order' : c.oncePerUser ? ' · once per customer' : ''}
              {c.minSubtotal > 0 ? ` · min ₹${c.minSubtotal}` : ''}
              {` · used ${c.usedCount}${c.usageLimit ? ` of ${c.usageLimit}` : ''}`}
            </span>
            <button type="button" className={`${button} ml-auto`} onClick={() => toggle(c)}>
              {c.active ? 'Turn off' : 'Turn on'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
