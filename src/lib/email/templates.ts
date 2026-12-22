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

/** Email shell: brand bar, white card, internal footer. Inline styles for email clients. */
function layout(title: string, body: string) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f3f5f5;font-family:Arial,Helvetica,sans-serif;color:#1f2937">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0f2a2a;padding:18px 24px;color:#ffffff;font-size:20px;font-weight:bold">${esc(site.name)}<div style="font-size:12px;font-weight:normal;color:#a7c4c0;margin-top:2px">Website enquiry alert</div></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 16px;font-size:20px;color:#0f2a2a">${esc(title)}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 24px;background:#f8faf9;font-size:12px;color:#6b7280;line-height:1.6">
Internal alert from the ${esc(site.name)} website. The buyer has not been sent any email.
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

const button = (href: string, label: string, color: string) =>
  `<a href="${esc(href)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px;margin:0 8px 8px 0">${esc(label)}</a>`

/** Alert to the business for every new enquiry. This is the only email sent; buyers get none. */
export function enquiryAlert(e: Enquiry, ref: string, productName?: string) {
  const items = details(e, productName)
  const digits = e.mobile.replace(/\D/g, '')
  const admin = absolute('/admin/enquiries')
  const from = (e.company || e.name || e.mobile).replace(/\s+/g, ' ').slice(0, 60)
  const greeting = `Hello${e.name ? ` ${e.name}` : ''}, this is ${site.name} regarding your enquiry ${ref}${productName ? ` for ${productName}` : ''}.`
  const promise = `The website promises a reply within ${site.replyWithin}.`
  const subject = `New enquiry from ${from}${productName ? ` — ${productName}` : ''} (${ref})`
  const actions = [
    button(`tel:+${digits}`, 'Call buyer', '#0f766e'),
    button(`https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`, 'WhatsApp buyer', '#16a34a'),
    e.email ? button(`mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent(`Your enquiry ${ref} — ${site.name}`)}&body=${encodeURIComponent(greeting)}`, 'Email buyer', '#2563eb') : '',
    button(admin, 'Open in admin', '#0f2a2a'),
  ].join('\n')
  const html = layout(`New enquiry ${ref}`, `
<p style="margin:0 0 16px;color:#6b7280;font-size:13px">Received ${esc(when())} IST</p>
<p style="margin:0 0 16px;background:#fef3c7;color:#78350f;border-radius:8px;padding:10px 12px;font-size:14px">${esc(promise)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin-bottom:16px">${items.map(([l, v]) => row(l, v)).join('')}</table>
<div style="font-size:13px;color:#6b7280;margin-bottom:4px">Requirement</div>
<div style="white-space:pre-wrap;background:#f3f5f5;border-radius:8px;padding:12px;font-size:14px;line-height:1.5">${esc(e.requirement)}</div>
<div style="margin:20px 0 0">
${actions}
</div>`)
  const text = [
    `New enquiry ${ref} (${when()} IST)`,
    promise,
    '',
    ...items.filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`),
    '',
    'Requirement:',
    e.requirement,
    '',
    `Admin: ${admin}`,
  ].join('\n')
  return { subject, html, text }
}
