import type { Metadata } from 'next'
import { pageOpenGraph } from '@/lib/seo'
import About from '@/views/About'

export const metadata: Metadata = {
  title: 'About Us — Pharma Distributor, Ghaziabad',
  description:
    'Nirmal Lifecare is a licensed pharma wholesaler and distributor on Dr Ambedkar Marg, Ghaziabad, with Form 20B & 21B drug licences. GST & Udyam registered.',
  alternates: { canonical: '/about' },
  openGraph: pageOpenGraph('/about'),
}

export default function Page() {
  return <About />
}
