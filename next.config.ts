import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // No ESLint setup in this project yet; type errors still fail the build.
  // Env vars without the NEXT_PUBLIC_ prefix are server-only by default; these are
  // passed to the browser explicitly because the site reads products from Supabase there.
  // Only values that are safe to be public belong here (never a service_role / secret key).
  env: {
    NEXT_SUPABASE_URL: process.env.NEXT_SUPABASE_URL ?? '',
    NEXT_SUPABASE_ANON_KEY: process.env.NEXT_SUPABASE_ANON_KEY ?? '',
    NEXT_SITE_URL: process.env.NEXT_SITE_URL ?? '',
    // Google Analytics ID; public by design (it appears in every page's HTML).
    NEXT_GA_ID: process.env.NEXT_GA_ID ?? '',
  },
}

export default nextConfig
