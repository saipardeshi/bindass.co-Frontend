import { getInvoice } from '../api/orders'

/**
 * Downloads an order's PDF invoice. It is fetched with the signed-in user's token (a plain link can't send it),
 * then saved through a temporary object URL.
 * @throws Error with a message meant for the customer
 */
export async function downloadInvoice(orderId) {
  let res
  try {
    res = await getInvoice(orderId)
  } catch (err) {
    // we asked for a file, so an error body also arrives as a Blob of JSON
    let message = 'Could not download the invoice. Please try again.'
    try {
      const body = JSON.parse(await err.response.data.text())
      if (body?.message) message = body.message
    } catch {
      /* keep the general message */
    }
    throw new Error(message, { cause: err })
  }

  const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `invoice-${String(orderId).slice(-8).toUpperCase()}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
