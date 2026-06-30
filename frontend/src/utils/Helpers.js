import { format, parseISO, formatDistanceToNow } from 'date-fns'

export const formatDate = (date, fmt = 'dd MMM yyyy') => {
  if (!date) return '—'
  try { return format(typeof date === 'string' ? parseISO(date) : date, fmt) }
  catch { return '—' }
}

export const formatTime = (time) => {
  if (!time) return '—'
  const [h, m] = time.split(':')
  const hour = parseInt(h)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${m} ${ampm}`
}

export const formatDateTime = (dt) => {
  if (!dt) return '—'
  try { return format(parseISO(dt), 'dd MMM yyyy, hh:mm a') }
  catch { return '—' }
}

export const fromNow = (dt) => {
  if (!dt) return ''
  try { return formatDistanceToNow(parseISO(dt), { addSuffix: true }) }
  catch { return '' }
}

export const formatCurrency = (amount) => {
  if (amount == null) return '₹0'
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount)
}

export const getInitials = (name = '') =>
  name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()

export const statusColor = (status) => {
  const map = {
    pending: 'badge-pending',
    approved: 'badge-approved',
    rejected: 'badge-rejected',
    cancelled: 'badge-cancelled',
    completed: 'badge-completed',
    verified: 'badge-verified',
  }
  return map[status] || 'badge-pending'
}

export const paymentMethodLabel = (method) => {
  const map = {
    upi: 'UPI',
    bank_transfer: 'Bank Transfer',
    cash: 'Cash',
    cheque: 'Cheque',
    neft: 'NEFT',
    imps: 'IMPS',
  }
  return map[method] || method || '—'
}

export const debounce = (fn, delay = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}