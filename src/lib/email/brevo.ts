import 'server-only'
import { site } from '@/data/site'

/**
 * Transactional email through Brevo (https://developers.brevo.com/reference/sendtransacemail).
 *
 * Server-only settings (never exposed to the browser — no NEXT_ prefix):
 *   BREVO_API_KEY        Brevo → SMTP & API → API keys (starts with "xkeysib-")
 *   BREVO_SENDER_EMAIL   a sender address verified in Brevo (Senders, domains & dedicated IPs)
 *   BREVO_SENDER_NAME    optional display name, defaults to the business name
 *   ENQUIRY_NOTIFY_EMAIL who gets new-enquiry alerts; comma-separate several, defaults to site.email
 */
const API_KEY = process.env.BREVO_API_KEY ?? ''
const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL ?? ''
const SENDER_NAME = process.env.BREVO_SENDER_NAME || site.name

export const brevoConfigured = Boolean(API_KEY && SENDER_EMAIL)

export const notifyRecipients = (process.env.ENQUIRY_NOTIFY_EMAIL || site.email)
  .split(',')
  .map((e) => e.trim())
  .filter(Boolean)
  .map((email) => ({ email }))

export interface Mail {
  to: { email: string; name?: string }[]
  subject: string
  html: string
  text: string
  replyTo?: { email: string; name?: string }
  tags?: string[]
}

/** Sends one email. Returns false (and logs why) instead of throwing, so a mail outage never loses an enquiry. */
export async function sendEmail(mail: Mail): Promise<boolean> {
  if (!brevoConfigured) {
    console.warn(`[email] Brevo not configured; skipped "${mail.subject}"`)
    return false
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: SENDER_EMAIL, name: SENDER_NAME },
        to: mail.to,
        replyTo: mail.replyTo,
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
        tags: mail.tags,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      console.error(`[email] Brevo ${res.status} for "${mail.subject}": ${(await res.text()).slice(0, 300)}`)
      return false
    }
    return true
  } catch (err) {
    console.error(`[email] Brevo request failed for "${mail.subject}":`, err)
    return false
  }
}
