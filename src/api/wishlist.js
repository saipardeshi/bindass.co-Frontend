import axiosClient from './axiosClient'

// Signed-in customers only. The server keeps the list on the account.
export const getWishlist = () => axiosClient.get('/api/auth/wishlist')
export const toggleWishlist = (productId) => axiosClient.put(`/api/auth/wishlist/${productId}`)
