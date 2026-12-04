import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQueryClient } from '@tanstack/react-query'
import { useCoupon } from '../hooks/useCoupon'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { formatINR } from '../utils/formatCurrency'
import { createOrder, verifyPayment } from '../api/orders'
import toast from 'react-hot-toast'

const STEPS = ['Address', 'Review', 'Payment']

export default function CheckoutPage() {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  // set once an order is in: this page stays mounted while it animates away, and the emptied cart
  // must not send the customer to /cart instead of their orders
  const orderPlaced = useRef(false)
  const { items, cartTotal, clearCart } = useCart()
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const coupon = useCoupon()
  const [method, setMethod] = useState('razorpay')

  const shipping = cartTotal >= 1299 ? 0 : 99
  const discount = coupon.quote?.discount ?? 0
  const total = cartTotal - discount + shipping

  useEffect(() => {
    if (orderPlaced.current) return
    if (!authLoading && !user) {
      toast.error('Please sign in to complete checkout')
      navigate('/auth?redirect=/checkout')
      return
    }

    // Redirect if cart is empty
    if (items.length === 0) {
      navigate('/cart')
      return
    }

    // Preload Razorpay script dynamically
    const scriptId = 'razorpay-checkout-script'
    let script = document.getElementById(scriptId)
    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.body.appendChild(script)
    }
  }, [user, authLoading, items, navigate])

  const [address, setAddress] = useState({
    name: user?.name || '', phone: '', line1: '', line2: '',
    city: '', state: '', pincode: '', country: 'India',
  })

  // the user object can arrive after first render — seed the name once, during render
  const [nameSeeded, setNameSeeded] = useState(!!user?.name)
  if (!nameSeeded && user?.name) {
    setNameSeeded(true)
    setAddress(p => ({ ...p, name: p.name || user.name }))
  }

  const handleChange = e =>
    setAddress(p => ({ ...p, [e.target.name]: e.target.value }))

  const orderPayload = (paymentMethod) => ({
    items: items.map(i => ({ productId: i._id || i.id, size: i.size, quantity: i.quantity })),
    shippingAddress: { ...address, pincode: address.pincode.trim() },
    paymentMethod,
    // send the shopper's code unless it was rejected: the server re-checks it and works out the discount,
    // and refuses the order rather than silently charging full price if it can't be honoured
    couponCode: coupon.error ? undefined : coupon.code || undefined,
  })

  const finishOrder = (message) => {
    orderPlaced.current = true
    coupon.remove()
    clearCart()
    queryClient.invalidateQueries({ queryKey: ['orders'] })
    toast.success(message)
    navigate('/orders')
  }

  const handleCashOrder = async () => {
    setLoading(true)
    try {
      await createOrder(orderPayload('cod'))
      finishOrder('Order placed! Pay in cash when it arrives.')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not place the order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true)
        return
      }
      const scriptId = 'razorpay-checkout-script'
      let script = document.getElementById(scriptId)
      if (!script) {
        script = document.createElement('script')
        script.id = scriptId
        script.src = 'https://checkout.razorpay.com/v1/checkout.js'
        script.async = true
        script.onload = () => resolve(true)
        script.onerror = () => resolve(false)
        document.body.appendChild(script)
      } else {
        // If script is already in DOM, it might already be loaded or in flight
        if (window.Razorpay) {
          resolve(true)
        } else {
          script.addEventListener('load', () => resolve(true), { once: true })
          script.addEventListener('error', () => resolve(false), { once: true })
          // Fallback check in case load event already passed
          setTimeout(() => {
            resolve(!!window.Razorpay)
          }, 1500)
        }
      }
    })
  }

  const handlePayment = async () => {
    const isScriptLoaded = await loadRazorpayScript()
    if (!isScriptLoaded || !window.Razorpay) {
      toast.error('Failed to load Razorpay gateway. Please check your internet connection.')
      return
    }

    setLoading(true)
    try {
      // 1. Create order on backend
      const { data } = await createOrder(orderPayload('razorpay'))

      // 2. Open Razorpay
      const resultData = data.data // ApiResponse's data field
      const razorpayKey = (resultData?.razorpayKeyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '').trim()
      if (!razorpayKey) {
        toast.error('Razorpay key is not configured.')
        setLoading(false)
        return
      }

      const options = {
        key: razorpayKey,
        amount: resultData?.order?.amount || Math.round(resultData.order.totalAmount * 100), // paise for Razorpay SDK
        currency: 'INR',
        name: 'BINDASS',
        description: 'Premium Unisex Hoodies',
        order_id: resultData.razorpayOrderId,
        handler: async (response) => {
          setLoading(true)
          try {
            await verifyPayment({
              orderId: resultData.order.id || resultData.order._id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
            })
            finishOrder('Order placed successfully!')
          } catch (verifyErr) {
            console.error('Payment verification error:', verifyErr)
            toast.error(verifyErr?.response?.data?.message || 'Payment verification failed.')
          } finally {
            setLoading(false)
          }
        },
        prefill: {
          name: address.name || user?.name || '',
          email: user?.email || '',
          contact: address.phone || '',
        },
        theme: { color: '#000000' },
        modal: {
          ondismiss: () => {
            setLoading(false)
            toast('Payment cancelled', { icon: 'ℹ️' })
          },
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (response) => {
        setLoading(false)
        console.error('Razorpay payment failed:', response.error)
        toast.error(response.error?.description || 'Payment failed or declined.')
      })
      rzp.open()
    } catch (err) {
      console.error('Payment error:', err)
      const msg = err?.response?.data?.message || err?.message || 'Payment failed. Please try again.'
      toast.error(msg)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen pt-16">
      <div className="max-w-3xl mx-auto px-6 py-16">
        {/* Steps */}
        <div className="flex items-center gap-0 mb-16">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center">
              <button
                onClick={() => i < step && setStep(i)}
                className={`flex items-center gap-2 font-mono text-[10px] tracking-widest uppercase transition-colors ${
                  i <= step ? 'text-white' : 'text-gray-700'
                }`}
              >
                <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-[9px] ${
                  i < step ? 'bg-white text-black border-white' :
                  i === step ? 'border-white text-white' :
                  'border-gray-800 text-gray-700'
                }`}>
                  {i < step ? '✓' : i + 1}
                </span>
                {s}
              </button>
              {i < STEPS.length - 1 && (
                <div className={`w-16 h-px mx-4 ${i < step ? 'bg-white/30' : 'bg-gray-800'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Step 0 — Address */}
        {step === 0 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="font-display text-4xl tracking-wider uppercase text-white mb-8">
              SHIPPING ADDRESS
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                { name: 'name', label: 'Full Name', col: 2 },
                { name: 'phone', label: 'Phone', col: 1 },
                { name: 'pincode', label: 'Pincode', col: 1 },
                { name: 'line1', label: 'Address Line 1', col: 2 },
                { name: 'line2', label: 'Address Line 2 (optional)', col: 2 },
                { name: 'city', label: 'City', col: 1 },
                { name: 'state', label: 'State', col: 1 },
              ].map(f => (
                <div key={f.name} className={`${f.col === 2 ? 'col-span-2' : 'col-span-1'}`}>
                  <label className="section-label text-gray-600 mb-2 block">{f.label}</label>
                  <input
                    name={f.name}
                    value={address[f.name]}
                    onChange={handleChange}
                    className="w-full bg-gray-900 border border-white/8 text-white font-sans text-sm px-4 py-3.5
                               focus:outline-none focus:border-white/20 transition-colors placeholder-gray-700"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => {
                const required = ['name', 'phone', 'line1', 'city', 'state', 'pincode']
                const missing = required.filter(k => !address[k].trim())
                if (missing.length > 0) {
                  toast.error('Please fill in all required fields')
                  return
                }
                const cleanPincode = address.pincode.trim()
                if (!/^[1-9]\d{5}$/.test(cleanPincode)) {
                  toast.error('Please enter a valid 6-digit PIN code')
                  return
                }
                // same rule as the server: 10–13 digits, optional leading +
                const cleanPhone = address.phone.replace(/[\s-]/g, '')
                if (!/^\+?\d{10,13}$/.test(cleanPhone)) {
                  toast.error('Please enter a valid phone number (10–13 digits)')
                  return
                }
                setAddress(p => ({ ...p, phone: cleanPhone, pincode: cleanPincode }))
                setStep(1)
              }}
              className="btn-primary mt-8 px-12"
            >
              Continue to Review
            </button>
          </motion.div>
        )}

        {/* Step 1 — Review */}
        {step === 1 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="font-display text-4xl tracking-wider uppercase text-white mb-8">
              ORDER REVIEW
            </h2>
            <div className="space-y-4 mb-8">
              {items.map(item => (
                <div key={`${item._id}-${item.size}`} className="flex justify-between items-center py-4 border-b border-white/5">
                  <div>
                    <p className="font-sans text-sm text-white">{item.name}</p>
                    <p className="font-mono text-[10px] text-gray-600 tracking-widest uppercase mt-0.5">
                      Size: {item.size} · Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-white">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border border-white/5 p-6 mb-8 space-y-2">
              <p className="font-mono text-[10px] text-gray-600 tracking-widest uppercase mb-4">
                Delivering To
              </p>
              <p className="font-sans text-sm text-white">{address.name}</p>
              <p className="font-sans text-sm text-gray-400">
                {address.line1}, {address.city}, {address.state} — {address.pincode}
              </p>
              <p className="font-sans text-sm text-gray-400">{address.phone}</p>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setStep(0)} className="btn-outline px-8">Back</button>
              <button onClick={() => setStep(2)} className="btn-primary px-12">Proceed to Pay</button>
            </div>
          </motion.div>
        )}

        {/* Step 2 — Payment */}
        {step === 2 && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h2 className="font-display text-4xl tracking-wider uppercase text-white mb-8">
              PAYMENT
            </h2>
            <div className="border border-white/5 p-8 mb-8 text-center space-y-4">
              <div>
                <p className="section-label text-silver mb-1 text-[10px]">Subtotal</p>
                <p className="font-mono text-lg text-gray-400">{formatINR(cartTotal)}</p>
              </div>
              {shipping > 0 ? (
                <div>
                  <p className="section-label text-silver mb-1 text-[10px]">Shipping</p>
                  <p className="font-mono text-lg text-gray-400">{formatINR(shipping)}</p>
                </div>
              ) : (
                <div>
                  <p className="section-label text-silver mb-1 text-[10px]">Shipping</p>
                  <p className="font-mono text-lg text-accent">FREE</p>
                </div>
              )}
              {discount > 0 && (
                <div>
                  <p className="section-label text-silver mb-1 text-[10px]">Discount ({coupon.quote.code})</p>
                  <p className="font-mono text-lg text-accent">−{formatINR(discount)}</p>
                </div>
              )}
              {coupon.error && <p role="alert" className="font-sans text-xs text-red-400">{coupon.error}</p>}
              <div className="border-t border-white/5 pt-4">
                <p className="section-label text-silver mb-1 text-[10px]">Total to Pay</p>
                <p className="font-mono text-4xl text-white font-bold">{formatINR(total)}</p>
              </div>
            </div>
            <fieldset className="grid sm:grid-cols-2 gap-3 mb-6">
              <legend className="section-label text-silver mb-3 text-[10px]">How would you like to pay?</legend>
              {[
                { id: 'razorpay', title: 'Pay online', note: 'UPI, cards and net banking through Razorpay' },
                { id: 'cod', title: 'Cash on delivery', note: 'Pay the courier when your order arrives' },
              ].map(o => (
                <label
                  key={o.id}
                  className={`cursor-pointer border p-4 transition-colors ${method === o.id ? 'border-white bg-white/5' : 'border-white/10 hover:border-white/30'}`}
                >
                  <span className="flex items-center gap-3">
                    <input type="radio" name="paymentMethod" value={o.id} checked={method === o.id} onChange={() => setMethod(o.id)} className="accent-white" />
                    <span className="font-sans text-sm text-white">{o.title}</span>
                  </span>
                  <span className="block font-sans text-xs text-gray-500 mt-2">{o.note}</span>
                </label>
              ))}
            </fieldset>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setStep(1)} className="btn-outline px-8">Back</button>
              <button
                onClick={method === 'cod' ? handleCashOrder : handlePayment}
                disabled={loading || coupon.checking} // never charge before the discount is known
                className="btn-primary px-12 disabled:opacity-50"
              >
                {loading ? 'Processing...' : coupon.checking ? 'Checking your code…' : method === 'cod' ? `Place order · ${formatINR(total)}` : `Pay ${formatINR(total)}`}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}