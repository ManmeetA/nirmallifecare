'use server'

import { after } from 'next/server'
import { headers } from 'next/headers'
import { supabaseConfigured } from '@/lib/supabase/config'
import { supabasePublic } from '@/lib/supabase/server'
import { getProduct } from '@/lib/catalog-server'
import { notifyRecipients, sendEmail } from '@/lib/email/brevo'
import { enquiryAlert, enquiryAutoReply } from '@/lib/email/templates'
import type { Enquiry } from '@/lib/types'

export type EnquiryResult = { ok: true; id: string } | { ok: false; error: string }

const SOURCES = ['home', 'contact', 'quote-modal', 'product', 'mobile'] as const
const TITLES = ['Mr.', 'Ms.', 'Mrs.', 'Dr.'] as const
const BUYER_TYPES = ['Retail pharmacy', 'Hospital', 'Distributor', 'Wholesaler', 'Nursing home', 'Other'] as const
const UNITS = ['Box', 'Strip', 'Vial', 'Bottle', 'Piece', 'Tube'] as const

const FAILED = 'Could not send your enquiry. Please call or WhatsApp us instead.'

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)
const oneOf = <T extends string>(v: unknown, list: readonly T[]) => (list as readonly unknown[]).includes(v) ? (v as T) : undefined

/** Re-checks everything the browser sent; the forms validate too, but this is the trust boundary. */
function clean(input: Enquiry): Enquiry | null {
  const source = oneOf(input?.source, SOURCES)
  const requirement = str(input?.requirement, 4000)
  const mobile = str(input?.mobile, 20)
  const email = str(input?.email, 254)
  if (!source || !requirement || !mobile || !/^\+?[\d\s-]{7,20}$/.test(mobile)) return null
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  const quantity = typeof input.quantity === 'number' && Number.isInteger(input.quantity) && input.quantity > 0 && input.quantity <= 10_000_000 ? input.quantity : undefined
  const productSlug = str(input.productSlug, 120)
  return {
    source,
    requirement,
    mobile,
    email,
    name: str(input.name, 120),
    title: oneOf(input.title, TITLES),
    company: str(input.company, 200),
    buyerType: oneOf(input.buyerType, BUYER_TYPES),
    country: str(input.country, 60),
    whatsapp: input.whatsapp === true,
    productSlug: productSlug && /^[a-z0-9-]+$/.test(productSlug) ? productSlug : undefined,
    quantity,
    unit: oneOf(input.unit, UNITS),
  }
}

// Best-effort flood guard per visitor IP (per server instance): 5 enquiries per 10 minutes.
const WINDOW_MS = 10 * 60_000
const LIMIT = 5
const hits = new Map<string, number[]>()
function tooMany(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW_MS) hits.delete(k)
  return recent.length > LIMIT
}

/** Saves an enquiry, then emails the business and (if an email was given) the buyer via Brevo. */
export async function submitEnquiry(input: Enquiry): Promise<EnquiryResult> {
  const e = clean(input)
  if (!e) return { ok: false, error: 'Please check your details and try again.' }

  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
  if (tooMany(ip)) return { ok: false, error: 'Too many enquiries in a short time. Please call or WhatsApp us instead.' }

  const id = crypto.randomUUID()
  const ref = `ENQ-${id.slice(0, 8).toUpperCase()}`

  if (supabaseConfigured) {
    const { error } = await supabasePublic().from('enquiries').insert({
      id,
      source: e.source,
      requirement: e.requirement,
      mobile: e.mobile,
      email: e.email ?? null,
      name: e.name ?? null,
      title: e.title ?? null,
      company: e.company ?? null,
      buyer_type: e.buyerType ?? null,
      country: e.country ?? null,
      whatsapp: !!e.whatsapp,
      product_slug: e.productSlug ?? null,
      quantity: e.quantity ?? null,
      unit: e.unit ?? null,
    })
    if (error) {
      console.error('[enquiry] insert failed:', error.message)
      return { ok: false, error: FAILED }
    }
  } else {
    console.info('[enquiry] Supabase not configured; enquiry not stored', ref)
  }

  // Emails go out after the response, so the buyer isn't kept waiting and a mail
  // problem can never make a saved enquiry look like it failed.
  after(async () => {
    const productName = e.productSlug ? (await getProduct(e.productSlug).catch(() => undefined))?.name : undefined
    const alert = enquiryAlert(e, ref, productName)
    const jobs = [
      sendEmail({ ...alert, to: notifyRecipients, replyTo: e.email ? { email: e.email, name: e.name } : undefined, tags: ['enquiry-alert'] }),
    ]
    if (e.email) {
      const reply = enquiryAutoReply(e, ref, productName)
      jobs.push(sendEmail({ ...reply, to: [{ email: e.email, name: e.name }], replyTo: notifyRecipients[0], tags: ['enquiry-auto-reply'] }))
    }
    await Promise.all(jobs)
  })

  return { ok: true, id: ref }
}
