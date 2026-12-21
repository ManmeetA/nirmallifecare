import { GoogleAnalytics } from '@next/third-parties/google'
import SiteShell from '@/components/Layout'
import JsonLd from '@/components/JsonLd'
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo'

// Google Analytics 4 measurement ID (G-XXXXXXXXXX). Analytics stays off until it is set,
// and runs only on the public site, never in the admin panel.
const GA_ID = process.env.NEXT_GA_ID

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Business + website entity on every public page (local search, knowledge panel). */}
      <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      <SiteShell>{children}</SiteShell>
      {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
    </>
  )
}
