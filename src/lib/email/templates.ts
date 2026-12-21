import 'server-only'
import { site } from '@/data/site'
import { absolute } from '@/lib/seo'
import type { Enquiry } from '@/lib/types'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const SOURCE_LABEL: Record<Enquiry['source'], string> = {
  home: 'Home page form',
  contact: 'Contact page',
  'quote-modal': 'Get quote form',
  product: 'Product page',
  mobile: 'Mobile enquiry bar',
}

const when = () => new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })

/** Shared email shell: brand bar, white card, footer with contact details. Inline styles for email clients. */
function layout(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f3f5f5;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0f2a2a;padding:18px 24px;color:#ffffff;font-size:20px;font-weight:bold">${esc(site.name)}<div style="font-size:12px;font-weight:normal;color:#a7c4c0;margin-top:2px">Pharma wholesaler &amp; distributor, Ghaziabad</div></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 16px;font-size:20px;color:#0f2a2a">${esc(title)}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 24px;background:#f8faf9;font-size:12px;color:#6b7280;line-height:1.6">
${esc(site.name)} · ${esc(site.addressLine)}, Ghaziabad, Uttar Pradesh 201001<br>
Phone / WhatsApp: ${esc(site.phone)} · <a href="mailto:${esc(site.email)}" style="color:#0f766e">${esc(site.email)}</a>
</td></tr></table></td></tr></table></body></html>`
}

const row = (label: string, value?: string | null) =>
  value ? `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;white-space:nowrap;vertical-align:top">${esc(label)}</td><td style="padding:6px 0;vertical-align:top">${esc(value)}</td></tr>` : ''

function details(e: Enquiry, productName?: string): [string, string | undefined][] {
  const qty = e.quantity ? `${e.quantity}${e.unit ? ` ${e.quantity > 1 ? (e.unit === 'Box' ? 'Boxes' : `${e.unit}s`) : e.unit}` : ''}` : undefined
  return [
    ['Name', [e.title, e.name].filter(Boolean).join(' ') || undefined],
    ['Mobile', `${e.mobile}${e.whatsapp ? ' (WhatsApp OK)' : ''}`],
    ['Email', e.email],
    ['Company', e.company],
    ['Buyer type', e.buyerType],
    ['Country', e.country],
    ['Product', productName ?? e.productSlug],
    ['Quantity', qty],
    ['Source', SOURCE_LABEL[e.source]],
  ]
}

/** Alert to the business for every new enquiry. */
export function enquiryAlert(e: Enquiry, ref: string, productName?: string) {
  const items = details(e, productName)
  const digits = e.mobile.replace(/\D/g, '')
  const subject = `New enquiry ${ref}${productName ? ` — ${productName}` : ''}`
  const html = layout(`New enquiry ${ref}`, `
<p style="margin:0 0 16px;color:#6b7280;font-size:13px">Received ${esc(when())} IST</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin-bottom:16px">${items.map(([l, v]) => row(l, v)).join('')}</table>
<div style="font-size:13px;color:#6b7280;margin-bottom:4px">Requirement</div>
<div style="white-space:pre-wrap;background:#f3f5f5;border-radius:8px;padding:12px;font-size:14px;line-height:1.5">${esc(e.requirement)}</div>
<p style="margin:20px 0 0">
<a href="tel:+${digits}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px;margin:0 8px 8px 0">Call</a>
<a href="https://wa.me/${digits}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px;margin:0 8px 8px 0">WhatsApp</a>
<a href="${esc(absolute('/admin/enquiries'))}" style="display:inline-block;background:#0f2a2a;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px;margin:0 8px 8px 0">Open in admin</a>
</p>`)
  const text = [
    `New enquiry ${ref} (${when()} IST)`,
    '',
    ...items.filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`),
    '',
    'Requirement:',
    e.requirement,
    '',
    `Admin: ${absolute('/admin/enquiries')}`,
  ].join('\n')
  return { subject, html, text }
}

/**
 * Confirmation to the buyer. Deliberately does not repeat what they typed (beyond a plain
 * name and our own product name), so the form can't be used to send arbitrary text to others.
 */
export function enquiryAutoReply(e: Enquiry, ref: string, productName?: string) {
  const plainName = e.name && /^[\p{L} .'-]{1,60}$/u.test(e.name.trim()) ? [e.title, e.name.trim()].filter(Boolean).join(' ') : ''
  const greeting = plainName ? `Dear ${plainName},` : 'Hello,'
  const about = productName ? ` for ${productName}` : ''
  const subject = `We received your enquiry${about} — ${site.name}`
  const html = layout('Thank you for your enquiry', `
<p style="margin:0 0 12px;font-size:15px;line-height:1.6">${esc(greeting)}</p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6">Thank you for contacting ${esc(site.name)}. We have received your enquiry${esc(about)} and will reply with rates and availability within ${esc(site.replyWithin)}.</p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6">Your reference number is <strong>${esc(ref)}</strong>. Please quote it if you call or message us.</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6">For anything urgent, call or WhatsApp us on <strong>${esc(site.phone)}</strong>.</p>
<a href="${esc(site.whatsappHref)}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px">Chat on WhatsApp</a>
<p style="margin:24px 0 0;font-size:15px;line-height:1.6">Regards,<br>${esc(site.name)}</p>
<p style="margin:20px 0 0;font-size:12px;color:#9ca3af">We supply only to licensed pharmacies, hospitals and distributors. If you did not send this enquiry, you can ignore this email.</p>`)
  const text = [
    greeting,
    '',
    `Thank you for contacting ${site.name}. We have received your enquiry${about} and will reply with rates and availability within ${site.replyWithin}.`,
    '',
    `Your reference number is ${ref}. Please quote it if you call or message us.`,
    `For anything urgent, call or WhatsApp us on ${site.phone}.`,
    '',
    'Regards,',
    site.name,
  ].join('\n')
  return { subject, html, text }
}
