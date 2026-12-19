// Uploads every image in public/product-images/ to Supabase Storage
// (bucket "product-images", folder "products/") and points the products at them.
//
//   bun scripts/upload-product-images.mjs            # upload + update products
//   bun scripts/upload-product-images.mjs --dry-run  # only show what would happen
//
// Signs in as an admin (email + password typed here, or ADMIN_EMAIL / ADMIN_PASSWORD
// env vars), so the database's RLS rules apply — no service_role key needed.
// Safe to re-run: files are overwritten in place and only changed products are updated.
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCAL_DIR = path.join(ROOT, 'public', 'product-images')
const BUCKET = 'product-images'
const FOLDER = 'products'
const dryRun = process.argv.includes('--dry-run')

// --- env from .env.local -------------------------------------------------------
const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^\s*[A-Z0-9_]+\s*=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if (!url || !anonKey) throw new Error('NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing in .env.local')

// --- prompt helpers (password is not echoed) -----------------------------------
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    if (hidden) {
      const write = rl._writeToOutput.bind(rl)
      rl._writeToOutput = (s) => (s.startsWith(question) ? write(s) : write('*'.repeat(s.length ? 1 : 0)))
    }
    rl.question(question, (answer) => {
      rl.close()
      if (hidden) process.stdout.write('\n')
      resolve(answer.trim())
    })
  })
}

const publicUrl = (file) => `${url}/storage/v1/object/public/${BUCKET}/${FOLDER}/${file}`

const files = fs.readdirSync(LOCAL_DIR).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()
console.log(`${files.length} images in public/product-images → ${BUCKET}/${FOLDER}/${dryRun ? '   (dry run)' : ''}`)

const supabase = createClient(url, anonKey, { auth: { persistSession: false } })

if (!dryRun) {
  const email = process.env.ADMIN_EMAIL || (await ask('Admin email: '))
  const password = process.env.ADMIN_PASSWORD || (await ask('Admin password: ', true))
  const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
  if (authError) throw new Error(`Sign-in failed: ${authError.message}`)
  const { data: isAdmin } = await supabase.rpc('is_admin')
  if (isAdmin !== true) throw new Error('Signed in, but this account is not in public.admin_users — uploads would be refused.')
  console.log('Signed in as admin.\n')
}

// --- 1. upload -------------------------------------------------------------------
let uploaded = 0
for (const file of files) {
  const target = `${FOLDER}/${file}`
  if (dryRun) {
    console.log(`  would upload ${file} → ${target}`)
    continue
  }
  const body = fs.readFileSync(path.join(LOCAL_DIR, file))
  const { error } = await supabase.storage.from(BUCKET).upload(target, body, {
    contentType: file.endsWith('.png') ? 'image/png' : file.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
    cacheControl: '31536000',
    upsert: true,
  })
  if (error) throw new Error(`Upload failed for ${file}: ${error.message}`)
  uploaded++
  process.stdout.write(`\r  uploaded ${uploaded}/${files.length}`)
}
if (!dryRun) console.log('\n')

// --- 2. point products at the storage URLs ------------------------------------
const { data: products, error: readError } = await supabase.from('products').select('id, slug, images')
if (readError) throw new Error(`Could not read products: ${readError.message}`)
let changed = 0
for (const p of products ?? []) {
  const next = (p.images ?? []).map((src) => {
    const file = src.split('/').pop()
    return src.startsWith('/product-images/') && files.includes(file) ? publicUrl(file) : src
  })
  if (JSON.stringify(next) === JSON.stringify(p.images)) continue
  changed++
  if (dryRun) {
    console.log(`  would update ${p.slug}: ${next.length} image(s)`)
    continue
  }
  const { error } = await supabase.from('products').update({ images: next }).eq('id', p.id)
  if (error) throw new Error(`Could not update ${p.slug}: ${error.message}`)
}
console.log(`${dryRun ? 'Would update' : 'Updated'} ${changed} product(s) to use Supabase Storage URLs.`)
if (!dryRun) {
  await supabase.auth.signOut()
  console.log(`Done. Example: ${publicUrl(files[0])}`)
}
