import axiosClient from './axiosClient'

// promo codes (signed-in customers)
export const validateCoupon = (code, items) => axiosClient.post('/api/coupons/validate', { code, items })

// reviews
export const getReviews = (productId) => axiosClient.get(`/api/reviews/${productId}`)
export const getRecentReviews = () => axiosClient.get('/api/reviews/recent')
export const getReviewStatus = (productId) => axiosClient.get(`/api/reviews/${productId}/me`)
export const createReview = (productId, data) => axiosClient.post(`/api/reviews/${productId}`, data)
export const deleteReview = (id) => axiosClient.delete(`/api/reviews/${id}`)

// orders
export const cancelOrder = (id) => axiosClient.put(`/api/orders/${id}/cancel`)
