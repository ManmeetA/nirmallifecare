'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, BadgeCheck, Compass, Eye, Handshake, HeartHandshake, IndianRupee, Quote, Scale, Stethoscope, TrendingUp } from 'lucide-react'
import { site } from '../data/site'
import { useUI } from '../context/ui'
import ProductArt from '../components/ProductArt'
import { Breadcrumbs, PageHero, Reveal, SectionHeading, Tilt } from '../components/primitives'

// One icon per entry in site.values, in the same order.
const VALUE_ICONS = [BadgeCheck, Scale, Handshake, HeartHandshake, IndianRupee, Stethoscope, TrendingUp]

const STEPS = [
  { t: 'Send enquiry', d: 'Share products, strength and quantity by form, call or WhatsApp.' },
  { t: 'Receive quote', d: 'We confirm rates, availability and dispatch date.' },
  { t: 'Confirm order', d: 'Approve the proforma invoice and complete payment.' },
  { t: 'Dispatch', d: 'Packed with batch and expiry details, shipped with tracking.' },
  { t: 'Delivery', d: 'We follow up until the order reaches you.' },
]

function Steps() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] })
  const width = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  return (
    <div ref={ref} className="relative">
      <div className="absolute left-[10%] right-[10%] top-6 hidden h-1 rounded-full bg-line lg:block">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-brand to-amber" style={{ width }} />
      </div>
      <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((s, i) => (
          <Reveal key={s.t} delay={i * 0.1}>
            <li className="group flex h-full flex-col items-center text-center">
              <span className="relative z-10 grid size-12 place-items-center rounded-full bg-brand text-lg font-bold text-white shadow-lg shadow-brand/30 ring-8 ring-mist transition-transform duration-500 group-hover:scale-110">
                {i + 1}
              </span>
              <div className="card mt-5 h-full w-full p-5 transition group-hover:-translate-y-1 group-hover:shadow-xl group-hover:shadow-brand/10">
                <h3 className="font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm text-muted">{s.d}</p>
              </div>
            </li>
          </Reveal>
        ))}
      </ol>
    </div>
  )
}

export default function About() {
  const { openQuote } = useUI()
  return (
    <>
      <PageHero dark>
        <Breadcrumbs light items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />
        <h1 className="mt-5 max-w-3xl break-words text-3xl font-extrabold min-[380px]:text-4xl leading-tight sm:text-6xl">
          Supplying quality medicines <span className="text-gradient">with care</span> since {site.since}.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-white/70">A licensed pharmaceutical wholesaler and distributor in Ghaziabad, supplying pharmacies, hospitals, clinics and distributors.</p>
      </PageHero>

      <section className="container-x grid items-center gap-12 py-12 lg:grid-cols-2">
        <Reveal>
          <Tilt max={6}>
            {/* Replace with an office, warehouse or team photo */}
            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-mint via-mist to-white shadow-2xl shadow-brand/15">
              <div className="absolute inset-0 grid-dots" />
              <div className="absolute -bottom-10 -right-10 size-48 rounded-full bg-amber/30 blur-3xl" />
              <div className="relative grid grid-cols-3 gap-4">
                {(['tablet', 'capsule', 'injection', 'syrup', 'drops', 'cream'] as const).map((f, i) => (
                  <div key={f} className="glass grid size-20 place-items-center rounded-2xl shadow-lg animate-float sm:size-24" style={{ animationDelay: `${-i * 0.8}s` }}>
                    <ProductArt form={f} className="size-3/4" />
                  </div>
                ))}
              </div>
            </div>
          </Tilt>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="eyebrow">Our story</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">A licensed wholesaler &amp; distributor buyers can rely on</h2>
          <p className="mt-5 leading-relaxed text-muted">Nirmal Lifecare was set up in {site.since} by {site.proprietor} at Suchitra Complex, Dr Ambedkar Marg, Ghaziabad. Together with Ashok Kumar, the team brings 30 years of combined experience in pharmaceutical marketing and manufacturing. The business is GST-registered and recognised as a micro enterprise under the Government of India’s Udyam (MSME) scheme.</p>
          <p className="mt-4 leading-relaxed text-muted">We hold Form 20B and 21B licences to sell and distribute drugs by wholesale, so we supply only to licensed pharmacies, hospitals, clinics, medical practitioners and distributors — with every sale under the supervision of a competent person, as the licences require.</p>
        </Reveal>
      </section>

      <section className="bg-mist/70 py-12">
        <div className="container-x">
          <SectionHeading center eyebrow={site.brandLine} title="What we stand for" />
          <div className="grid gap-5 md:grid-cols-2">
            {[
              { Icon: Compass, t: 'Our mission', d: site.mission },
              { Icon: Eye, t: 'Our vision', d: site.vision },
            ].map(({ Icon, t, d }, i) => (
              <Reveal key={t} delay={i * 0.08}>
                <div className="group card relative h-full overflow-hidden p-7 transition hover:-translate-y-1 hover:shadow-2xl hover:shadow-brand/10">
                  <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-brand to-amber transition-transform duration-500 group-hover:scale-x-100" />
                  <Icon className="size-8 text-brand" />
                  <h3 className="mt-4 text-xl font-bold">{t}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <h3 className="mt-12 text-center text-2xl font-bold">Our core values</h3>
          <ul className="mt-6 flex flex-wrap justify-center gap-4">
            {site.values.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? BadgeCheck
              return (
                <li key={v.name} className="card flex w-full gap-4 p-5 sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] lg:flex-col lg:gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint text-brand"><Icon className="size-5" /></span>
                  <div className="min-w-0">
                    <h4 className="font-bold">{v.name}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{v.text}</p>
                  </div>
                </li>
              )
            })}
          </ul>

          <Reveal>
            <figure className="mt-12 rounded-3xl bg-ink px-6 py-10 text-center text-white sm:px-12">
              <figcaption className="text-xs font-semibold uppercase tracking-widest text-amber">Our business philosophy</figcaption>
              <blockquote className="mx-auto mt-4 max-w-3xl text-lg font-semibold leading-relaxed sm:text-2xl">“{site.philosophy}”</blockquote>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <p className="eyebrow">Factsheet</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Company at a glance</h2>
          <p className="mt-4 text-muted">Registration and licence details for buyers completing vendor onboarding. Numbers are partly hidden to prevent misuse.</p>
        </Reveal>
        <Reveal delay={0.1}>
          <dl className="overflow-hidden rounded-2xl border border-line">
            {[
              { label: 'Trade name', value: site.name },
              { label: 'Proprietor', value: site.proprietor },
              { label: 'Legal status', value: 'Proprietorship' },
              { label: 'Nature of business', value: 'Wholesale and distribution of pharmaceutical and medical goods' },
              { label: 'GSTIN', value: site.gst },
              ...site.drugLicences.map((l) => ({ label: `Drug licence · Form ${l.form}`, value: `${l.number} — ${l.scope}` })),
              { label: 'Licence validity', value: `Issued ${site.licenceIssued} · valid till ${site.licenceValidTill}` },
              { label: 'MSME (Udyam)', value: `${site.udyam} · Micro enterprise` },
              { label: 'Trade mark', value: `Application ${site.trademark.number} (Class ${site.trademark.class}) · ${site.trademark.status}` },
              { label: 'Registered address', value: `${site.addressLine}, ${site.cityLine}` },
            ].map((f, i) => (
              <div key={f.label} className={`grid text-sm transition hover:bg-mint/50 sm:grid-cols-[1fr_1.3fr] ${i % 2 ? 'bg-white' : 'bg-mist/60'}`}>
                <dt className="px-4 pt-3 text-xs text-muted sm:px-5 sm:py-3.5 sm:text-sm">{f.label}</dt>
                <dd className="break-words px-4 pb-3 pt-0.5 font-semibold sm:px-5 sm:py-3.5">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      <section className="bg-mist/70 py-12">
        <div className="container-x">
          <SectionHeading center eyebrow="Simple process" title="How ordering works" />
          <Steps />
        </div>
      </section>

      <section className="container-x py-12">
        <SectionHeading center eyebrow="Our team" title="The people behind Nirmal Lifecare" />
        <div className="mx-auto mt-10 grid max-w-4xl gap-5 md:grid-cols-2">
          {site.team.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.08}>
              <article className="card h-full p-7">
                <div className="flex items-center gap-4">
                  <div className="grid size-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-600 text-xl font-bold text-white ring-4 ring-mint" aria-hidden>
                    {m.name.split(' ').map((w) => w[0]).join('')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl font-bold">{m.name}</h3>
                    <p className="text-sm font-semibold text-brand">{m.role}</p>
                  </div>
                </div>
                <p className="mt-4 inline-flex rounded-full bg-mint px-3 py-1 text-xs font-semibold text-brand">{m.experience}</p>
                <p className="mt-4 leading-relaxed text-muted">{m.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.1}>
          <figure className="mx-auto mt-12 max-w-3xl text-center">
            <Quote className="mx-auto size-10 text-amber" />
            <blockquote className="mt-3 text-xl font-bold leading-snug sm:text-3xl">“{site.proprietorMessage}”</blockquote>
            <figcaption className="mt-4 text-muted"><span className="font-semibold text-ink">{site.proprietor}</span> · Proprietor, Nirmal Lifecare</figcaption>
          </figure>
        </Reveal>
      </section>

      <section className="container-x pb-12">
        <Reveal>
          <div className="relative flex flex-col items-center justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-r from-brand to-brand-600 p-8 text-center sm:flex-row sm:p-10 sm:text-left">
            <div className="absolute -right-10 -top-10 size-60 rounded-full bg-amber/30 blur-3xl animate-blob" />
            <h2 className="relative text-2xl font-bold text-white sm:text-3xl">Ready to place a bulk order?</h2>
            <div className="relative flex flex-wrap justify-center gap-3">
              <button onClick={() => openQuote()} className="btn-amber btn-shine">Request a quote <ArrowRight className="size-4" /></button>
              <Link href="/contact" className="btn-outline-light">Contact us</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}
