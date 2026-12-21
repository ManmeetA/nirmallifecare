import type { Metadata } from 'next'
import { pageOpenGraph } from '@/lib/seo'
import Contact from '@/views/Contact'

export const metadata: Metadata = {
  title: 'Contact Us — Pharma Wholesaler, Ghaziabad',
  description:
    'Visit Nirmal Lifecare at Suchitra Complex, Dr Ambedkar Marg, Ghaziabad, or call / WhatsApp +91 99712 22355 for wholesale medicine rates.',
  alternates: { canonical: '/contact' },
  openGraph: pageOpenGraph('/contact'),
}

export default function Page() {
  return <Contact />
}
