-- ⚠️  DELETES every product, category, testimonial and enquiry, then rebuilds the
-- database from init.sql + products-catalog.sql. Paste the whole file into the Supabase SQL Editor.
--
--   * The old rows are first copied to the private schema "reset_backup".
--   * Admin access is put back. Logins (Authentication → Users) and Storage images are not touched.
--   * It is one transaction: if anything fails, nothing changes.
--   * If "reset_backup" already exists it stops, so an earlier backup is never overwritten.
--     Once you no longer need that backup:  drop schema reset_backup cascade;

begin;

-- 1. Back up
create schema reset_backup;
create table reset_backup.admin_users  as table public.admin_users;
create table reset_backup.categories   as table public.categories;
create table reset_backup.products     as table public.products;
create table reset_backup.testimonials as table public.testimonials;
create table reset_backup.enquiries    as table public.enquiries;

-- 2. Drop
drop table public.enquiries, public.testimonials, public.products, public.categories, public.admin_users;

-- 3. Rebuild the schema (init.sql)
-- Nirmal Lifecare — initial schema.
-- Run in the Supabase SQL editor (or `supabase db push`), then run supabase/seed.sql.
--
-- Access model (enforced by RLS, not by the app):
--   * Anyone can read active products, categories and published testimonials.
--   * Anyone can submit an enquiry, but cannot read enquiries back.
--   * Only users listed in public.admin_users can change data or read enquiries.

create extension if not exists pgcrypto;

-- ── Admins ──────────────────────────────────────────────────────────────────
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ── Catalog ─────────────────────────────────────────────────────────────────
create table if not exists public.categories (
  slug        text primary key,
  name        text not null,
  short       text not null,
  form        text not null check (form in ('tablet','capsule','injection','syrup','cream','drops','cardiac','oncology')),
  description text not null default '',
  sort_order  int  not null default 0
);

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  category    text not null references public.categories (slug) on update cascade,
  strength    text not null default '',
  pack        text not null default '',
  unit        text not null default 'Strip' check (unit in ('Box','Strip','Vial','Bottle','Piece','Tube')),
  composition text not null default '',
  therapy     text[] not null default '{}',
  packaging   text not null default 'Strip' check (packaging in ('Strip','Box','Bottle','Vial','Tube')),
  price       numeric(12,2) check (price is null or price >= 0),
  moq         int check (moq is null or moq > 0),
  featured    boolean not null default false,
  is_active   boolean not null default true,
  description text,
  images      text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_featured_idx on public.products (featured) where featured;

create table if not exists public.testimonials (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  role         text not null default '',
  initials     text not null default '',
  rating       int  not null default 5 check (rating between 1 and 5),
  date         text not null default '',
  topic        text not null default 'Product quality' check (topic in ('Product quality','Response','Delivery')),
  text         text not null,
  is_published boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ── Enquiries (from the quote pop-up, contact page and home form) ───────────
create table if not exists public.enquiries (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  source       text not null check (source in ('home','contact','quote-modal','product','mobile')),
  requirement  text not null check (char_length(requirement) between 1 and 4000),
  mobile       text not null check (char_length(mobile) between 7 and 20),
  email        text check (email is null or char_length(email) <= 254),
  name         text check (name is null or char_length(name) <= 120),
  title        text,
  company      text check (company is null or char_length(company) <= 200),
  buyer_type   text,
  country      text,
  whatsapp     boolean not null default false,
  product_slug text,
  quantity     int check (quantity is null or quantity > 0),
  unit         text,
  status       text not null default 'new' check (status in ('new','contacted','closed')),
  notes        text
);

create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

-- ── updated_at trigger ──────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ── Row level security ──────────────────────────────────────────────────────
alter table public.admin_users  enable row level security;
alter table public.categories   enable row level security;
alter table public.products     enable row level security;
alter table public.testimonials enable row level security;
alter table public.enquiries    enable row level security;

drop policy if exists "admins read admin list" on public.admin_users;
create policy "admins read admin list" on public.admin_users
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);
drop policy if exists "admins write categories" on public.categories;
create policy "admins write categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products
  for select to anon, authenticated using (is_active or public.is_admin());
drop policy if exists "admins write products" on public.products;
create policy "admins write products" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read published testimonials" on public.testimonials;
create policy "public read published testimonials" on public.testimonials
  for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists "admins write testimonials" on public.testimonials;
create policy "admins write testimonials" on public.testimonials
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone submits enquiries" on public.enquiries;
create policy "anyone submits enquiries" on public.enquiries
  for insert to anon, authenticated with check (status = 'new' and notes is null);
drop policy if exists "admins read enquiries" on public.enquiries;
create policy "admins read enquiries" on public.enquiries
  for select to authenticated using (public.is_admin());
drop policy if exists "admins update enquiries" on public.enquiries;
create policy "admins update enquiries" on public.enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete enquiries" on public.enquiries;
create policy "admins delete enquiries" on public.enquiries
  for delete to authenticated using (public.is_admin());

-- ── Storage: product images (public read, admin write) ─────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

-- SELECT is needed too: upserts check for an existing file and the API reads back the row.
drop policy if exists "admins read product images" on storage.objects;
create policy "admins read product images" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins upload product images" on storage.objects;
create policy "admins upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins update product images" on storage.objects;
create policy "admins update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- 4. Table permissions for the website's API roles; the row level security above still decides which rows.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.categories, public.products, public.testimonials to anon;
grant insert on public.enquiries to anon;
grant select on public.admin_users to authenticated;
grant select, insert, update, delete on public.categories, public.products, public.testimonials, public.enquiries to authenticated;
grant all on public.admin_users, public.categories, public.products, public.testimonials, public.enquiries to service_role;

-- 5. Load the catalogue (products-catalog.sql)
-- Nirmal Lifecare product catalogue — 29 products.
-- Transcribed from the scanned product boxes:
--   Scan_20261218_221138.pdf (pages A_p01–A_p42) and Scan_20261218_222553.pdf (pages B_p01–B_p16).
-- Strengths and manufacturers are taken from the back panel of each box.
--
-- Run in the Supabase SQL Editor AFTER supabase/migrations/20261029000000_init.sql.
-- Safe to re-run: categories and products are upserted by slug.
-- Prices are left empty ("Price on request") — set them in the admin panel.
-- Images: front and back of each box, in Supabase Storage (bucket product-images, folder products/).
-- Upload them first with:  bun scripts/upload-product-images.mjs   (or drag them into that folder in the dashboard).



-- 1. Categories used by these products
insert into public.categories (slug, name, short, form, description, sort_order) values
  ('tablets', 'Tablets', 'Tb', 'tablet', 'Analgesic, anti-infective, gastro, anti-allergic, neuro and nutraceutical tablets in strip packs.', 0),
  ('capsules', 'Capsules', 'Cp', 'capsule', 'Gastro and probiotic capsules from licensed manufacturers.', 1),
  ('syrups', 'Syrups & Oral Solutions', 'Sy', 'syrup', 'Oral solutions and liquids in standard bottle sizes.', 2),
  ('cardiac-diabetic', 'Diabetic Care', 'Dc', 'cardiac', 'Medicines for the long-term management of diabetes.', 3)
on conflict (slug) do update set
  name = excluded.name, short = excluded.short, form = excluded.form,
  description = excluded.description, sort_order = excluded.sort_order;

-- 2. Products
insert into public.products (slug, name, category, strength, pack, unit, composition, therapy, packaging, price, moq, featured, is_active, description, images) values
  -- GabaBur-M Tablets (A_p01–02)
  ('gababur-m-tablets', 'GabaBur-M Tablets', 'tablets', '300 mg / 500 mcg', '10 x 10 Tablets', 'Strip', 'Gabapentin IP 300 mg + Methylcobalamin IP 500 mcg', array['Neuro']::text[], 'Strip', null, null, false, true, 'Gabapentin & Methylcobalamin Tablets. Composition: Gabapentin IP 300 mg + Methylcobalamin IP 500 mcg. Pack: 10 x 10 Tablets. Marketed by Burgeon. Manufactured by Systole Remedies Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/gababur-m-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/gababur-m-tablets-2.jpg']::text[]),
  -- Cefria-AZ Tablets (A_p03–04)
  ('cefria-az-tablets', 'Cefria-AZ Tablets', 'tablets', '200 mg / 250 mg', '10 x 10 Tablets', 'Strip', 'Cefixime 200 mg + Azithromycin 250 mg + Lactic Acid Bacillus 2.5 billion spores', array['Anti-infective']::text[], 'Strip', null, null, false, true, 'Cefixime, Azithromycin & Lactic Acid Bacillus Tablets. Composition: Cefixime 200 mg + Azithromycin 250 mg + Lactic Acid Bacillus 2.5 billion spores. Pack: 10 x 10 Tablets. Manufactured by Symbiosis Pharmaceuticals Pvt. Ltd. Schedule H1 prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/cefria-az-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/cefria-az-tablets-2.jpg']::text[]),
  -- Janclav-625 Tablets (A_p05–06)
  ('janclav-625-tablets', 'Janclav-625 Tablets', 'tablets', '500 mg / 125 mg', '10 x 10 Tablets', 'Strip', 'Amoxycillin 500 mg + Clavulanic Acid 125 mg + Lactic Acid Bacillus 60 million spores', array['Anti-infective']::text[], 'Strip', null, null, false, true, 'Amoxycillin, Potassium Clavulanate & Lactic Acid Bacillus Tablets. Composition: Amoxycillin 500 mg + Clavulanic Acid 125 mg + Lactic Acid Bacillus 60 million spores. Pack: 10 x 10 Tablets. Manufactured by Theon Pharmaceuticals Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/janclav-625-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/janclav-625-tablets-2.jpg']::text[]),
  -- Esso-L Capsules (A_p07–08)
  ('esso-l-capsules', 'Esso-L Capsules', 'capsules', '40 mg / 75 mg', '10 x 10 Capsules', 'Strip', 'Esomeprazole 40 mg (enteric coated pellets) + Levosulpiride 75 mg (sustained release pellets)', array['Gastro']::text[], 'Strip', null, null, false, true, 'Esomeprazole (EC) & Levosulpiride (SR) Capsules. Composition: Esomeprazole 40 mg (enteric coated pellets) + Levosulpiride 75 mg (sustained release pellets). Pack: 10 x 10 Capsules. Manufactured by Systole Remedies Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/esso-l-capsules.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/esso-l-capsules-2.jpg']::text[]),
  -- Fexo-M Tablets (A_p09–10)
  ('fexo-m-tablets', 'Fexo-M Tablets', 'tablets', '120 mg / 10 mg', '10 x 10 Tablets', 'Strip', 'Fexofenadine Hydrochloride IP 120 mg + Montelukast 10 mg', array['Anti-allergic']::text[], 'Strip', null, null, false, true, 'Fexofenadine & Montelukast Chewable Tablets. Composition: Fexofenadine Hydrochloride IP 120 mg + Montelukast 10 mg. Pack: 10 x 10 Tablets. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/fexo-m-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/fexo-m-tablets-2.jpg']::text[]),
  -- Rifazim 400 Tablets (A_p11–12)
  ('rifazim-400-tablets', 'Rifazim 400 Tablets', 'tablets', '400 mg', '10 x 10 Tablets', 'Strip', 'Rifaximin IP 400 mg', array['Anti-infective', 'Gastro']::text[], 'Strip', null, null, false, true, 'Rifaximin Tablets IP. Composition: Rifaximin IP 400 mg. Pack: 10 x 10 Tablets. Marketed by Selaginella. Manufactured by Aspo Pharmaceuticals LLP. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/rifazim-400-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/rifazim-400-tablets-2.jpg']::text[]),
  -- Reebone-XT Tablets (A_p13–14)
  ('reebone-xt-tablets', 'Reebone-XT Tablets', 'tablets', 'Multi-ingredient', '10 x 10 Tablets', 'Strip', 'Calcium Carbonate 224.76 mg + Pyridoxine HCl 1.8 mg + Folic Acid 150 mcg + Cyanocobalamin 2.2 mcg + Calcitriol 0.25 mcg', array['Supplement']::text[], 'Strip', null, null, false, true, 'Calcium Carbonate, Pyridoxine, Folic Acid, Cyanocobalamin & Calcitriol Tablets. Composition: Calcium Carbonate 224.76 mg + Pyridoxine HCl 1.8 mg + Folic Acid 150 mcg + Cyanocobalamin 2.2 mcg + Calcitriol 0.25 mcg. Pack: 10 x 10 Tablets. Nutraceutical / health supplement — not a medicine.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/reebone-xt-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/reebone-xt-tablets-2.jpg']::text[]),
  -- Racid-D Capsules (A_p15–16)
  ('racid-d-capsules', 'Racid-D Capsules', 'capsules', '20 mg / 30 mg', '10 x 10 Capsules', 'Strip', 'Rabeprazole Sodium IP 20 mg (enteric coated pellets) + Domperidone IP 30 mg (sustained release pellets)', array['Gastro']::text[], 'Strip', null, null, false, true, 'Rabeprazole Sodium (EC) & Domperidone (SR) Capsules. Composition: Rabeprazole Sodium IP 20 mg (enteric coated pellets) + Domperidone IP 30 mg (sustained release pellets). Pack: 10 x 10 Capsules. Manufactured by Green Enviro Co. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/racid-d-capsules.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/racid-d-capsules-2.jpg']::text[]),
  -- Dimo-M Tablets (A_p17–18)
  ('dimo-m-tablets', 'Dimo-M Tablets', 'tablets', '250 mg / 80 mg', '10 x 10 Tablets', 'Strip', 'Mefenamic Acid IP 250 mg + Drotaverine Hydrochloride 80 mg', array['Analgesic']::text[], 'Strip', null, null, false, true, 'Mefenamic Acid & Drotaverine HCl Tablets. Composition: Mefenamic Acid IP 250 mg + Drotaverine Hydrochloride 80 mg. Pack: 10 x 10 Tablets. Manufactured by Green Enviro Co. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/dimo-m-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/dimo-m-tablets-2.jpg']::text[]),
  -- Norbile-300 Tablets (A_p19–20)
  ('norbile-300-tablets', 'Norbile-300 Tablets', 'tablets', '300 mg', '5 x 20 Tablets', 'Strip', 'Ursodeoxycholic Acid IP 300 mg', array['Gastro']::text[], 'Strip', null, null, false, true, 'Ursodeoxycholic Acid Tablets IP. Composition: Ursodeoxycholic Acid IP 300 mg. Pack: 5 x 20 Tablets. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/norbile-300-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/norbile-300-tablets-2.jpg']::text[]),
  -- Saisone-6 Tablets (A_p21–22)
  ('saisone-6-tablets', 'Saisone-6 Tablets', 'tablets', '6 mg', '10 x 10 Tablets', 'Strip', 'Deflazacort 6 mg', array['Anti-inflammatory']::text[], 'Strip', null, null, false, true, 'Deflazacort Tablets. Composition: Deflazacort 6 mg. Pack: 10 x 10 Tablets. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-6-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-6-tablets-2.jpg']::text[]),
  -- Saisone-12 Tablets (A_p23–24)
  ('saisone-12-tablets', 'Saisone-12 Tablets', 'tablets', '12 mg', '10 x 10 Tablets', 'Strip', 'Deflazacort 12 mg', array['Anti-inflammatory']::text[], 'Strip', null, null, false, true, 'Deflazacort Tablets. Composition: Deflazacort 12 mg. Pack: 10 x 10 Tablets. Manufactured by Green Enviro Co. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-12-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-12-tablets-2.jpg']::text[]),
  -- Etojan-MR Tablets (A_p25–26)
  ('etojan-mr-tablets', 'Etojan-MR Tablets', 'tablets', '60 mg / 4 mg', '10 x 10 Tablets', 'Strip', 'Etoricoxib IP 60 mg + Thiocolchicoside IP 4 mg', array['Analgesic']::text[], 'Strip', null, null, false, true, 'Etoricoxib & Thiocolchicoside Tablets. Composition: Etoricoxib IP 60 mg + Thiocolchicoside IP 4 mg. Pack: 10 x 10 Tablets. Manufactured by Systole Remedies Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etojan-mr-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etojan-mr-tablets-2.jpg']::text[]),
  -- Etojan-P Tablets (A_p27–28)
  ('etojan-p-tablets', 'Etojan-P Tablets', 'tablets', '325 mg / 60 mg', '10 x 10 Tablets', 'Strip', 'Paracetamol IP 325 mg + Etoricoxib IP 60 mg', array['Analgesic']::text[], 'Strip', null, null, false, true, 'Paracetamol & Etoricoxib Tablets. Composition: Paracetamol IP 325 mg + Etoricoxib IP 60 mg. Pack: 10 x 10 Tablets. Manufactured by Systole Remedies Pvt. Ltd. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etojan-p-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etojan-p-tablets-2.jpg']::text[]),
  -- Segiflam-SP Tablets (A_p29–30)
  ('segiflam-sp-tablets', 'Segiflam-SP Tablets', 'tablets', '100 mg / 325 mg / 15 mg', '10 x 10 Tablets', 'Strip', 'Aceclofenac IP 100 mg + Paracetamol IP 325 mg + Serratiopeptidase IP 15 mg (30,000 units)', array['Analgesic']::text[], 'Strip', null, null, false, true, 'Aceclofenac, Paracetamol & Serratiopeptidase Tablets. Composition: Aceclofenac IP 100 mg + Paracetamol IP 325 mg + Serratiopeptidase IP 15 mg (30,000 units). Pack: 10 x 10 Tablets. Marketed by Selaginella. Manufactured by Aspo Pharmaceuticals LLP. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/segiflam-sp-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/segiflam-sp-tablets-2.jpg']::text[]),
  -- Saisone-30 Tablets (A_p31–32)
  ('saisone-30-tablets', 'Saisone-30 Tablets', 'tablets', '30 mg', '10 x 10 Tablets', 'Strip', 'Deflazacort 30 mg', array['Anti-inflammatory']::text[], 'Strip', null, null, false, true, 'Deflazacort Tablets. Composition: Deflazacort 30 mg. Pack: 10 x 10 Tablets. Manufactured by Green Enviro Co. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-30-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/saisone-30-tablets-2.jpg']::text[]),
  -- Truheptin Tablets (A_p33–34)
  ('truheptin-tablets', 'Truheptin Tablets', 'tablets', 'Multi-ingredient', '3 x 10 Tablets', 'Strip', 'Metadoxine 500 mg + Silymarin 140 mg + L-Ornithine L-Aspartate 150 mg + Vitamin B6 3 mg + Folic Acid 1.5 mg', array['Gastro', 'Supplement']::text[], 'Strip', null, null, false, true, 'Metadoxine, Silymarin, L-Ornithine L-Aspartate, Vitamin B6 & Folic Acid Tablets. Composition: Metadoxine 500 mg + Silymarin 140 mg + L-Ornithine L-Aspartate 150 mg + Vitamin B6 3 mg + Folic Acid 1.5 mg. Pack: 3 x 10 Tablets. Manufactured by 4U Formulations. Nutraceutical / health supplement — not a medicine.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/truheptin-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/truheptin-tablets-2.jpg']::text[]),
  -- Norbile-150 Tablets (A_p35–36)
  ('norbile-150-tablets', 'Norbile-150 Tablets', 'tablets', '150 mg', '2 x 5 x 10 Tablets', 'Strip', 'Ursodeoxycholic Acid IP 150 mg', array['Gastro']::text[], 'Strip', null, null, false, true, 'Ursodeoxycholic Acid Tablets IP. Composition: Ursodeoxycholic Acid IP 150 mg. Pack: 2 x 5 x 10 Tablets. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/norbile-150-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/norbile-150-tablets-2.jpg']::text[]),
  -- Pruzen-2 Tablets (A_p37–38)
  ('pruzen-2-tablets', 'Pruzen-2 Tablets', 'tablets', '2 mg', '10 x 10 Tablets', 'Strip', 'Prucalopride Succinate eq. to Prucalopride 2 mg', array['Gastro']::text[], 'Strip', null, null, false, true, 'Prucalopride Tablets. Composition: Prucalopride Succinate eq. to Prucalopride 2 mg. Pack: 10 x 10 Tablets. Manufactured by Helax Health Care Pvt. Ltd. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/pruzen-2-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/pruzen-2-tablets-2.jpg']::text[]),
  -- Lexazep-Plus Tablets (A_p39–40)
  ('lexazep-plus-tablets', 'Lexazep-Plus Tablets', 'tablets', '10 mg / 0.5 mg', '', 'Strip', 'Escitalopram 10 mg + Clonazepam IP 0.5 mg', array['Neuro']::text[], 'Strip', null, null, false, false, 'Clonazepam & Escitalopram Oxalate Tablets IP. Composition: Escitalopram 10 mg + Clonazepam IP 0.5 mg. Manufactured by Badrivas Biotech Pvt. Ltd. Schedule H (NRx — contains Clonazepam) prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/lexazep-plus-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/lexazep-plus-tablets-2.jpg']::text[]),
  -- Riaflux M Tablets (A_p41–42)
  ('riaflux-m-tablets', 'Riaflux M Tablets', 'tablets', '0.5 mg / 10 mg', '10 x 10 Tablets', 'Strip', 'Flupentixol 0.5 mg + Melitracen 10 mg', array['Neuro']::text[], 'Strip', null, null, false, true, 'Flupentixol & Melitracen Tablets. Composition: Flupentixol 0.5 mg + Melitracen 10 mg. Pack: 10 x 10 Tablets. Manufactured by Oxford Pharma. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/riaflux-m-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/riaflux-m-tablets-2.jpg']::text[]),
  -- Genovir-DT-800 Tablets (B_p01–02)
  ('genovir-dt-800-tablets', 'Genovir-DT-800 Tablets', 'tablets', '800 mg', '10 x 10 Tablets', 'Strip', 'Aciclovir IP 800 mg', array['Anti-infective']::text[], 'Strip', null, null, true, true, 'Aciclovir Dispersible Tablets IP. Composition: Aciclovir IP 800 mg. Pack: 10 x 10 Tablets. Marketed by Nirmal Lifecare. Manufactured by Cent Cure Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/genovir-dt-800-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/genovir-dt-800-tablets-2.jpg']::text[]),
  -- Bilani-M Tablets (B_p03–04)
  ('bilani-m-tablets', 'Bilani-M Tablets', 'tablets', '20 mg / 10 mg', '10 x 10 Tablets', 'Strip', 'Bilastine IP 20 mg + Montelukast 10 mg', array['Anti-allergic']::text[], 'Strip', null, null, true, true, 'Bilastine & Montelukast Tablets. Composition: Bilastine IP 20 mg + Montelukast 10 mg. Pack: 10 x 10 Tablets. Marketed by Nirmal Lifecare. Manufactured by Azot Life Sciences. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/bilani-m-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/bilani-m-tablets-2.jpg']::text[]),
  -- Bilani-20 Tablets (B_p05–06)
  ('bilani-20-tablets', 'Bilani-20 Tablets', 'tablets', '20 mg', '10 x 10 Tablets', 'Strip', 'Bilastine 20 mg', array['Anti-allergic']::text[], 'Strip', null, null, false, true, 'Bilastine Tablets. Composition: Bilastine 20 mg. Pack: 10 x 10 Tablets. Manufactured by Sorbax Pharmaceuticals Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/bilani-20-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/bilani-20-tablets-2.jpg']::text[]),
  -- Nizamet 50/500 Tablets (B_p07–08)
  ('nizamet-50-500-tablets', 'Nizamet 50/500 Tablets', 'cardiac-diabetic', '50 mg / 500 mg', '10 x 15 Tablets', 'Strip', 'Sitagliptin 50 mg + Metformin Hydrochloride IP 500 mg', array['Diabetic']::text[], 'Strip', null, null, false, true, 'Sitagliptin & Metformin Hydrochloride Tablets. Composition: Sitagliptin 50 mg + Metformin Hydrochloride IP 500 mg. Pack: 10 x 15 Tablets. Manufactured by Sorbax Pharmaceuticals Pvt. Ltd. Schedule H & G prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/nizamet-50-500-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/nizamet-50-500-tablets-2.jpg']::text[]),
  -- EaseGo Oral Solution (B_p09–10)
  ('easego-oral-solution', 'EaseGo Oral Solution', 'syrups', 'Concentrate', '200 ml Bottle', 'Bottle', 'Polyethylene Glycol 3350 + Sodium Chloride + Sodium Bicarbonate + Potassium Chloride (orange flavour, sugar free)', array['Gastro']::text[], 'Bottle', null, null, true, true, 'Polyethylene Glycol, Sodium Chloride, Sodium Bicarbonate & Potassium Chloride Concentrate for Oral Solution. Composition: Polyethylene Glycol 3350 + Sodium Chloride + Sodium Bicarbonate + Potassium Chloride (orange flavour, sugar free). Pack: 200 ml Bottle. Marketed by Nirmal Lifecare. Supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/easego-oral-solution.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/easego-oral-solution-2.jpg']::text[]),
  -- Etoni-T4 Tablets (B_p11–12)
  ('etoni-t4-tablets', 'Etoni-T4 Tablets', 'tablets', '60 mg / 4 mg', '10 x 10 Tablets', 'Strip', 'Etoricoxib IP 60 mg + Thiocolchicoside IP 4 mg', array['Analgesic']::text[], 'Strip', null, null, true, true, 'Etoricoxib & Thiocolchicoside Tablets. Composition: Etoricoxib IP 60 mg + Thiocolchicoside IP 4 mg. Pack: 10 x 10 Tablets. Marketed by Nirmal Lifecare. Manufactured by Helax Health Care Pvt. Ltd. Schedule H prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etoni-t4-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/etoni-t4-tablets-2.jpg']::text[]),
  -- Empani-L 25/5 Tablets (B_p13–14)
  ('empani-l-25-5-tablets', 'Empani-L 25/5 Tablets', 'cardiac-diabetic', '25 mg / 5 mg', '10 x 10 Tablets', 'Strip', 'Empagliflozin 25 mg + Linagliptin 5 mg', array['Diabetic']::text[], 'Strip', null, null, true, true, 'Empagliflozin & Linagliptin Tablets. Composition: Empagliflozin 25 mg + Linagliptin 5 mg. Pack: 10 x 10 Tablets. Marketed by Nirmal Lifecare. Manufactured by Helax Health Care Pvt. Ltd. Prescription medicine — supplied only to licensed pharmacies, hospitals and distributors.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/empani-l-25-5-tablets.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/empani-l-25-5-tablets-2.jpg']::text[]),
  -- Ni-Biotic Capsules (B_p15–16)
  ('ni-biotic-capsules', 'Ni-Biotic Capsules', 'capsules', 'Multi-ingredient', '10 x 10 Capsules', 'Strip', 'Lactobacillus acidophilus 500 Billion CFU + Lacticaseibacillus rhamnosus 1 Billion CFU + Saccharomyces boulardii 30 Million CFU + Lactobacillus lactis 30 Million CFU + Bifidobacterium longum 1 Billion CFU + Bacillus clausii 2 Billion CFU + Fructo-oligosaccharides 100 mg', array['Gastro', 'Supplement']::text[], 'Strip', null, null, false, true, 'Probiotics & Prebiotics Capsules. Composition: Lactobacillus acidophilus 500 Billion CFU + Lacticaseibacillus rhamnosus 1 Billion CFU + Saccharomyces boulardii 30 Million CFU + Lactobacillus lactis 30 Million CFU + Bifidobacterium longum 1 Billion CFU + Bacillus clausii 2 Billion CFU + Fructo-oligosaccharides 100 mg. Pack: 10 x 10 Capsules. Nutraceutical / health supplement — not a medicine.', array['https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/ni-biotic-capsules.jpg', 'https://tfevddxmyfpfatpcfxqq.supabase.co/storage/v1/object/public/product-images/products/ni-biotic-capsules-2.jpg']::text[])
on conflict (slug) do update set
  name = excluded.name, category = excluded.category, strength = excluded.strength,
  pack = excluded.pack, unit = excluded.unit, composition = excluded.composition,
  therapy = excluded.therapy, packaging = excluded.packaging, featured = excluded.featured,
  is_active = excluded.is_active, description = excluded.description, images = excluded.images;



-- Optional: if supabase/seed.sql (the old placeholder catalogue) was ever run, remove its
-- demo products by un-commenting the block below.
-- delete from public.products where slug not in (
--   'gababur-m-tablets',
--   'cefria-az-tablets',
--   'janclav-625-tablets',
--   'esso-l-capsules',
--   'fexo-m-tablets',
--   'rifazim-400-tablets',
--   'reebone-xt-tablets',
--   'racid-d-capsules',
--   'dimo-m-tablets',
--   'norbile-300-tablets',
--   'saisone-6-tablets',
--   'saisone-12-tablets',
--   'etojan-mr-tablets',
--   'etojan-p-tablets',
--   'segiflam-sp-tablets',
--   'saisone-30-tablets',
--   'truheptin-tablets',
--   'norbile-150-tablets',
--   'pruzen-2-tablets',
--   'lexazep-plus-tablets',
--   'riaflux-m-tablets',
--   'genovir-dt-800-tablets',
--   'bilani-m-tablets',
--   'bilani-20-tablets',
--   'nizamet-50-500-tablets',
--   'easego-oral-solution',
--   'etoni-t4-tablets',
--   'empani-l-25-5-tablets',
--   'ni-biotic-capsules'
-- );

-- 6. Put admin access back
insert into public.admin_users select * from reset_backup.admin_users on conflict do nothing;

commit;

-- Check: expect 29 products, 4 categories, and your usual number of admins.
select
  (select count(*) from public.products)          as products,
  (select count(*) from public.categories)        as categories,
  (select count(*) from public.admin_users)       as admins,
  (select count(*) from reset_backup.enquiries)   as enquiries_backed_up;
