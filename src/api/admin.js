import axiosClient from './axiosClient'

/* Every route here is refused by the server unless the signed-in user is an ADMIN. */
const data = (res) => res.data.data

export const getDashboard = () => axiosClient.get('/api/admin/dashboard').then(data)
export const getRevenueChart = () => axiosClient.get('/api/admin/revenue-chart').then(data)

export const getAllOrders = (params) => axiosClient.get('/api/orders', { params }).then(data)
export const updateOrderStatus = (id, body) => axiosClient.put(`/api/orders/${id}/status`, body).then(data)

export const getAdminProducts = (params) => axiosClient.get('/api/admin/products', { params }).then(data)
export const createProduct = (body) => axiosClient.post('/api/products', body).then(data)
export const updateProduct = (id, body) => axiosClient.put(`/api/products/${id}`, body).then(data)
export const deleteProduct = (id) => axiosClient.delete(`/api/products/${id}`).then(data)

export const uploadImages = (files) => {
  const form = new FormData()
  files.forEach((f) => form.append('images', f))
  return axiosClient
    .post('/api/upload/images', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 90000 })
    .then(data)
}

export const getCoupons = () => axiosClient.get('/api/admin/coupons').then(data)
export const createCoupon = (body) => axiosClient.post('/api/admin/coupons', body).then(data)
export const setCouponActive = (code, active) => axiosClient.put(`/api/admin/coupons/${code}/active`, { active }).then(data)

export const getAdminReviews = () => axiosClient.get('/api/admin/reviews').then(data)
export const removeReview = (id) => axiosClient.delete(`/api/admin/reviews/${id}`).then(data)
