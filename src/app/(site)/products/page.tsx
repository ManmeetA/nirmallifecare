import type { Metadata } from 'next'
import { pageOpenGraph } from '@/lib/seo'
import Products from '@/views/Products'

export const metadata: Metadata = {
  title: 'Wholesale Medicines in Ghaziabad',
  description:
    'Wholesale tablets, capsules, injections, syrups, drops, cardiac & diabetic medicines from a licensed distributor in Ghaziabad. Enquire for bulk rates.',
  alternates: { canonical: '/products' },
  openGraph: pageOpenGraph('/products'),
}

export default function Page() {
  return <Products />
}
