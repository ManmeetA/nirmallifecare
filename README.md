# Nirmal Lifecare — website & admin

Pharmaceutical trader & exporter website, built from `Nirmal-Life-Care-Website-Mockups.pdf` (v1, Oct 2026),
with an admin panel for managing products and buyer enquiries.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion ·
Supabase (Postgres, Auth, Storage)

## Run

```bash
npm install
npm run dev      # http://localhost:3000  ·  admin at /admin
npm run build    # type-check + production build
npm start        # serve the production build
```

Without Supabase keys the public site runs on the starter catalog in `src/data/`, and `/admin` shows setup steps.

## Connect Supabase (one-time)

1. **Create a project** at supabase.com.
2. **Create the schema.** Open SQL Editor and run
   `supabase/migrations/20261029000000_init.sql`, then `supabase/seed.sql`
   (8 categories, 43 starter products, placeholder testimonials).
   This also creates the public `product-images` storage bucket.
3. **Add the keys.** Copy `.env.example` to `.env.local` and fill in Project Settings → API:
   ```
   NEXT_SUPABASE_URL=https://<project>.supabase.co
   NEXT_SUPABASE_ANON_KEY=<anon or publishable key>
   ```
   Never use the `service_role` / secret key here — everything works through RLS with the public key.
4. **Lock down sign-ups.** Authentication → Sign In / Providers → turn **off** “Allow new users to sign up”.
5. **Create an admin.** Authentication → Users → *Add user* (email + password, auto-confirm). Then in SQL Editor:
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'you@yourdomain.com';
   ```
6. Restart `npm run dev`, open `/admin`, and sign in.

## Admin panel (`/admin`)

| Screen | What it does |
| --- | --- |
| Dashboard | Product / featured / hidden / new-enquiry counts, latest enquiries, products per category |
| Products | Search, filter by category and status, one-click **Featured** and **Live** toggles, edit, delete |
| Add / edit product | All fields from the product page, auto URL slug, price or “price on request”, therapy tags, drag-and-drop image upload with reordering (first = cover), live preview card |
| Enquiries | Inbox of every form submission (quote pop-up, contact page, home form) with New / Contacted / Closed, call / WhatsApp / email buttons and private notes |

Saving a product revalidates the public pages, so changes are live immediately.

### Security model

- **Authentication:** Supabase Auth (email + password). `src/middleware.ts` refreshes the session and sends
  signed-out visitors to `/admin/login`.
- **Authorisation:** only users listed in `public.admin_users` are admins. The admin layout checks this, and —
  more importantly — every table and the image bucket enforce it with **row-level security**
  (`public.is_admin()`), so the rules hold even if someone calls the API directly.
- Visitors can read active products, categories and published testimonials, and can *insert* enquiries,
  but cannot read enquiries back.

## Where things live

```
supabase/
  migrations/…_init.sql   tables, RLS policies, storage bucket
  seed.sql                starter data (regenerate: node scripts/generate-seed.ts)
src/
  middleware.ts           admin session guard
  app/(site)/             public routes (metadata, static params, 404s)
  app/admin/              admin routes: login, (panel)/ dashboard, products, enquiries
  views/                  public page UIs
  components/             site chrome, product cards, quote modal, search
  components/admin/       admin shell, product form, tables, inbox
  lib/api.ts              public data access (Supabase, or starter catalog fallback)
  lib/admin-api.ts        admin data access (CRUD, image upload, enquiries)
  lib/catalog-server.ts   server-side reads for route metadata / static params
  lib/supabase/           browser / server clients, row ↔ type mappers, config
  data/site.ts            company details — every [bracketed] placeholder from the mockup
```

## Enquiry emails (Brevo)

Every enquiry is saved to Supabase and then emailed through Brevo: an alert to the business (with Call, WhatsApp and admin buttons, reply goes straight to the buyer) and, when the buyer gave an email, a confirmation with their reference number. Emails are sent after the form responds, so a mail problem never loses an enquiry; failures are logged as `[email]` in the server logs.

1. In Brevo, **Senders, domains & dedicated IPs → Domains**: add `nirmallifecare.com` and add the DNS records it shows (DKIM, DMARC, Brevo code) at the domain registrar. Without this, mail lands in spam.
2. **Senders**: add the from address, e.g. `enquiries@nirmallifecare.com`.
3. **SMTP & API → API keys**: create a key. If Brevo's *Authorised IPs* is on, allow the hosting provider's IPs or turn it off.
4. Set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, optionally `BREVO_SENDER_NAME` and `ENQUIRY_NOTIFY_EMAIL` (see `.env.example`) on the host and in `.env.local`, then redeploy / restart.

Code: `src/app/actions/enquiry.ts` (validation, save, send), `src/lib/email/` (Brevo client and templates).

## Google Search Console & Analytics (at launch)

Set these in the hosting provider's environment variables (and `.env.local` for testing), then redeploy:

- `NEXT_SITE_URL=https://www.nirmallifecare.com` (required for correct canonical links and sitemap).
- **Search Console:** add the property for the www domain, choose *HTML tag* verification and copy the `content="…"` value into `NEXT_GOOGLE_SITE_VERIFICATION`. After it verifies, go to *Sitemaps* and submit `sitemap.xml`.
- **Google Analytics:** create a GA4 property with a web data stream for the site and copy its Measurement ID (`G-…`) into `NEXT_GA_ID`. Analytics loads only on the public site (never in `/admin`), and the privacy policy switches to wording that mentions Google Analytics automatically. Leave it empty to keep analytics off.

## Before launch — client content still needed

- Everything in `[brackets]` in `src/data/site.ts` (phone, email, GST, IEC, address, facts, director, story copy).
- Phone/WhatsApp links (`phoneHref`, `whatsappHref`) currently point at a dummy number.
- `site.stats` (500+ products, 1,200+ buyers…) are **sample figures** — replace with real numbers or remove.
- Real testimonials (edit the `testimonials` table), the oncology range, prices, images and descriptions (via the admin).
- Logo, hero/about/director photos, Google Maps embed URL (`views/Contact.tsx`), privacy & terms copy.
