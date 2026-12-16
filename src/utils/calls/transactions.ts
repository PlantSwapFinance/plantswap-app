// Transactions
//
// Logs the on-chain transactions sent from the app. Logging must never break the app,
// so every call swallows errors (including the 404 in dev, where Netlify functions don't run)
// and resolves to null.

const safeJson = (response, fallback) => {
  if (!response.ok) return Promise.resolve(fallback)
  return response.text().then((text) => {
    if (!text) return fallback
    try {
      return JSON.parse(text)
    } catch {
      return fallback
    }
  })
}

const createTransaction = (data) => {
  return fetch('/.netlify/functions/transactions-create', {
    body: JSON.stringify(data),
    method: 'POST',
  })
    .then((response) => safeJson(response, null))
    .catch(() => null)
}

// Events of one transaction, sent as one array (created in order by the function).
const createEvents = (events) => {
  return fetch('/.netlify/functions/events-create', {
    body: JSON.stringify(events),
    method: 'POST',
  })
    .then((response) => safeJson(response, null))
    .catch(() => null)
}

const readTransaction = (refId) => {
  return fetch(`/.netlify/functions/transactions-read/${refId}`)
    .then((response) => safeJson(response, null))
    .catch(() => null)
}

const readTransactionsByUserId = (userId) => {
  return fetch(`/.netlify/functions/transactions-read-by-userId/${userId}`)
    .then((response) => safeJson(response, []))
    .catch(() => [])
}

const readTransactionsByTxHash = (txHash) => {
  return fetch(`/.netlify/functions/transactions-read-by-txHash/${txHash}`)
    .then((response) => safeJson(response, []))
    .catch(() => [])
}

export default {
  createTransaction,
  createEvents,
  readTransaction,
  readTransactionsByUserId,
  readTransactionsByTxHash,
}
