import jsPDF from 'jspdf'
import 'jspdf-autotable'
import { formatDate, formatTime, formatCurrency, formatDateTime, paymentMethodLabel } from './helpers'

export function generateReceiptPDF(booking) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()

  // Header
  doc.setFillColor(5, 150, 105) // emerald-600
  doc.rect(0, 0, W, 90, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('Anna Gem School', 40, 40)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text('Playground Booking — Payment Receipt', 40, 60)

  doc.setFontSize(10)
  doc.text(`Receipt No: ${booking.receipt_number || '—'}`, W - 200, 40)
  doc.text(`Issued: ${formatDateTime(booking.issued_at || new Date())}`, W - 200, 56)

  // Body
  doc.setTextColor(20, 20, 20)
  let y = 130

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Booking Information', 40, y)
  doc.setDrawColor(220, 220, 220)
  doc.line(40, y + 6, W - 40, y + 6)
  y += 26

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  const rows1 = [
    ['Booking Number', booking.booking_number],
    ['School Name', booking.school_name],
    ['School Code', booking.school_code],
    ['Date & Time', `${formatDate(booking.date || booking.slot_date)} · ${formatTime(booking.start_time)} – ${formatTime(booking.end_time)}`],
    ['Purpose', booking.purpose || '—'],
  ]
  rows1.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold'); doc.text(`${label}:`, 40, y)
    doc.setFont('helvetica', 'normal'); doc.text(String(val || '—'), 200, y)
    y += 20
  })

  y += 10
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Payment Information', 40, y)
  doc.line(40, y + 6, W - 40, y + 6)
  y += 26

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  const rows2 = [
    ['Payment Number', booking.payment_number],
    ['Payment Method', paymentMethodLabel(booking.payment_method)],
    ['Transaction Ref', booking.transaction_ref],
    ['Payment Date', formatDate(booking.payment_date)],
    ['Amount Paid', formatCurrency(booking.paid_amount || booking.amount)],
  ]
  rows2.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold'); doc.text(`${label}:`, 40, y)
    doc.setFont('helvetica', 'normal'); doc.text(String(val || '—'), 200, y)
    y += 20
  })

  // Total box
  y += 20
  doc.setFillColor(236, 253, 245) // emerald-50
  doc.roundedRect(40, y, W - 80, 50, 6, 6, 'F')
  doc.setTextColor(5, 150, 105)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('Total Amount Paid', 56, y + 30)
  doc.setFontSize(16)
  doc.text(formatCurrency(booking.paid_amount || booking.amount), W - 56, y + 30, { align: 'right' })

  // Footer
  doc.setTextColor(150, 150, 150)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('This is a system-generated receipt issued by Anna Gem School Playground Booking Portal.', 40, 780)
  doc.text(`Generated on ${formatDateTime(new Date())}`, 40, 792)

  doc.save(`Receipt-${booking.receipt_number || booking.booking_number}.pdf`)
}