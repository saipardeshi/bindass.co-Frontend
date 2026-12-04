/* Shared class names for the admin screens (kept in one place so they stay consistent). */
export const card = 'border border-white/10 bg-gray-950/60'
export const field =
  'w-full bg-gray-900 border border-white/10 text-white font-sans text-sm px-3 py-2 focus:outline-none focus:border-white/40'
export const label = 'block font-mono text-[10px] tracking-widest uppercase text-gray-500 mb-1'
export const button =
  'font-mono text-[10px] tracking-widest uppercase px-4 py-2 border border-white/20 text-white hover:bg-white hover:text-black transition-colors disabled:opacity-40 disabled:pointer-events-none'
export const dangerButton =
  'font-mono text-[10px] tracking-widest uppercase px-4 py-2 border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40'
export const muted = 'font-sans text-sm text-gray-500'

export const errorText = (err, fallback = 'Something went wrong') => err?.response?.data?.message || fallback

export const shortId = (id) => (id ? id.slice(-8).toUpperCase() : '')

export const shortDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
