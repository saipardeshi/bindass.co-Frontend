import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { createProduct, deleteProduct, getAdminProducts, updateProduct, uploadImages } from '../../api/admin'
import { thumbUrl } from '../../utils/cloudinaryHelpers'
import { formatINR } from '../../utils/formatCurrency'
import { button, card, dangerButton, errorText, field, label, muted } from './ui'

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

const toStock = (values, sizes) => Object.fromEntries(sizes.map((s) => [s, Math.max(0, parseInt(values[s], 10) || 0)]))

function StockInputs({ sizes, values, onChange }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      {sizes.map((s) => (
        <label key={s}>
          <span className={label}>{s}</span>
          <input className={field} type="number" min="0" value={values[s] ?? ''} onChange={(e) => onChange({ ...values, [s]: e.target.value })} />
        </label>
      ))}
    </div>
  )
}

const Flag = ({ checked, onChange, children }) => (
  <label className="flex items-center gap-2 font-sans text-sm text-gray-300">
    <input type="checkbox" className="accent-white" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {children}
  </label>
)

function Editor({ product, onDone }) {
  const sizes = product.sizes?.length ? product.sizes : SIZES
  const [price, setPrice] = useState(product.price)
  const [originalPrice, setOriginalPrice] = useState(product.originalPrice ?? '')
  const [stock, setStock] = useState(product.stock ?? {})
  const [published, setPublished] = useState(product.isPublished)
  const [featured, setFeatured] = useState(product.isFeatured)
  const [isNew, setIsNew] = useState(product.isNew)
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await updateProduct(product.id, {
        price: Number(price),
        ...(originalPrice !== '' ? { originalPrice: Number(originalPrice) } : {}),
        stock: toStock(stock, sizes),
        published,
        featured,
        newProduct: isNew,
      })
      toast.success('Saved')
      onDone()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Delete "${product.name}" permanently? To only hide it, untick Published instead.`)) return
    try {
      await deleteProduct(product.id)
      toast.success('Product deleted')
      onDone()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <form onSubmit={save} className="mt-4 pt-4 border-t border-white/5 space-y-4">
      <div className="grid grid-cols-2 gap-3 max-w-md">
        <label>
          <span className={label}>Price ₹</span>
          <input className={field} type="number" min="1" required value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label>
          <span className={label}>Original price ₹</span>
          <input className={field} type="number" min="1" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} />
        </label>
      </div>
      <div>
        <span className={label}>Stock by size</span>
        <StockInputs sizes={sizes} values={stock} onChange={setStock} />
      </div>
      <div className="flex flex-wrap gap-5">
        <Flag checked={published} onChange={setPublished}>Published</Flag>
        <Flag checked={featured} onChange={setFeatured}>Featured</Flag>
        <Flag checked={isNew} onChange={setIsNew}>New arrival</Flag>
      </div>
      <div className="flex gap-2">
        <button type="submit" className={button} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className={dangerButton} onClick={remove}>Delete</button>
      </div>
    </form>
  )
}

const EMPTY = { name: '', description: '', price: '', originalPrice: '', images: [], stock: {}, featured: false, isNew: true }

function NewProduct({ onDone }) {
  const [form, setForm] = useState(EMPTY)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const upload = async (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!files.length) return
    setUploading(true)
    try {
      const done = await uploadImages(files)
      setForm((f) => ({ ...f, images: [...f.images, ...done.map((d) => d.publicId)] }))
    } catch (err) {
      toast.error(errorText(err, 'Upload failed. Check the Cloudinary settings on the server.'))
    } finally {
      setUploading(false)
    }
  }

  const save = async (e) => {
    e.preventDefault()
    if (form.images.length === 0) return toast.error('Add at least one image')
    setBusy(true)
    try {
      await createProduct({
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        ...(form.originalPrice ? { originalPrice: Number(form.originalPrice) } : {}),
        images: form.images,
        sizes: SIZES,
        stock: toStock(form.stock, SIZES),
        featured: form.featured,
        newProduct: form.isNew,
      })
      toast.success('Product added')
      setForm(EMPTY)
      onDone()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className={`${card} p-5 mb-6 space-y-4`}>
      <div className="grid md:grid-cols-3 gap-3">
        <label>
          <span className={label}>Name</span>
          <input className={field} required maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label>
          <span className={label}>Price ₹</span>
          <input className={field} type="number" min="1" required value={form.price} onChange={(e) => set('price', e.target.value)} />
        </label>
        <label>
          <span className={label}>Original price ₹ (optional)</span>
          <input className={field} type="number" min="1" value={form.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Description</span>
        <textarea className={`${field} min-h-[80px]`} required value={form.description} onChange={(e) => set('description', e.target.value)} />
      </label>
      <div>
        <span className={label}>Images</span>
        <div className="flex flex-wrap items-center gap-2">
          {form.images.map((id) => (
            <button key={id} type="button" title="Remove image" onClick={() => set('images', form.images.filter((x) => x !== id))}>
              <img src={thumbUrl(id)} alt="" className="w-16 h-20 object-cover border border-white/10" />
            </button>
          ))}
          <label className={`${button} cursor-pointer`}>
            {uploading ? 'Uploading…' : 'Upload'}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={upload} disabled={uploading} />
          </label>
        </div>
      </div>
      <div>
        <span className={label}>Stock by size</span>
        <StockInputs sizes={SIZES} values={form.stock} onChange={(v) => set('stock', v)} />
      </div>
      <div className="flex flex-wrap gap-5">
        <Flag checked={form.featured} onChange={(v) => set('featured', v)}>Featured</Flag>
        <Flag checked={form.isNew} onChange={(v) => set('isNew', v)}>New arrival</Flag>
      </div>
      <button type="submit" className={button} disabled={busy || uploading}>{busy ? 'Adding…' : 'Add product'}</button>
    </form>
  )
}

export default function ProductsTab() {
  const queryClient = useQueryClient()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'products', q, page],
    queryFn: () => getAdminProducts({ page, size: 20, ...(q ? { q } : {}) }),
  })
  const refresh = () => {
    setEditing(null)
    queryClient.invalidateQueries({ queryKey: ['admin'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['product'] })
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        <input
          className={`${field} !w-64`}
          placeholder="Search by name"
          aria-label="Search products"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(0)
          }}
        />
        <button type="button" className={button} onClick={() => setAdding((v) => !v)}>
          {adding ? 'Close' : 'Add product'}
        </button>
      </div>

      {adding && <NewProduct onDone={() => { setAdding(false); refresh() }} />}

      {isLoading && <p className={muted}>Loading…</p>}
      {isError && <p className={muted}>Could not load products.</p>}

      <ul className="space-y-2">
        {data?.content.map((p) => {
          const left = Object.values(p.stock ?? {}).reduce((a, b) => a + b, 0)
          return (
            <li key={p.id} className={`${card} p-3`}>
              <div className="flex items-center gap-4">
                <img src={thumbUrl(p.images?.[0])} alt="" loading="lazy" className="w-10 h-12 object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="font-sans text-sm text-white truncate">{p.name}</p>
                  <p className="font-mono text-[10px] text-gray-500">
                    {formatINR(p.price)} · <span className={left === 0 ? 'text-red-400' : ''}>{left} in stock</span>
                    {!p.isPublished && ' · hidden'}
                    {p.isFeatured && ' · featured'}
                  </p>
                </div>
                <button type="button" className={`${button} ml-auto`} onClick={() => setEditing(editing === p.id ? null : p.id)}>
                  {editing === p.id ? 'Close' : 'Edit'}
                </button>
              </div>
              {editing === p.id && <Editor product={p} onDone={refresh} />}
            </li>
          )
        })}
      </ul>

      {data && data.totalPages > 1 && (
        <div className="flex items-center gap-3 mt-4">
          <button type="button" className={button} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span className={muted}>Page {page + 1} of {data.totalPages}</span>
          <button type="button" className={button} disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  )
}
