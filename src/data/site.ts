// Company details, taken from Nirmal Lifecare's GST certificate (REG-06), drug licences
// (Forms 20B / 21B), Udyam certificate and trade-mark application. Values still in
// [brackets] were not in those documents — fill them in when the client confirms them.
export const site = {
  name: 'Nirmal Lifecare',
  tagline: 'Licensed pharmaceutical wholesaler & distributor',
  blurb: 'Licensed wholesale distributor of pharmaceutical tablets, capsules, injections and speciality medicines, based in Ghaziabad, Uttar Pradesh.',
  phone: '+91 74282 92121',
  phoneHref: 'tel:+917428292121',
  whatsappHref: 'https://wa.me/917428292121',
  email: 'nirmallifecare99@gmail.com',
  emailHref: 'mailto:nirmallifecare99@gmail.com',

  // Registrations and licences — masked on purpose. The full numbers are NOT stored in
  // the site code (the GSTIN contains the proprietor's PAN).
  gst: '09••••••••••1Z4',
  drugLicences: [
    { form: '20B', number: 'UP1420B•••593', scope: 'Drugs other than those in Schedules C, C(1) and X' },
    { form: '21B', number: 'UP1421B•••569', scope: 'Drugs in Schedules C and C(1), excluding Schedule X' },
  ],
  licenceIssued: '28 Sep 2024',
  licenceValidTill: '27 Sep 2029',
  udyam: 'UDYAM-UP-29-•••••88',
  trademark: { number: '6715198', status: 'Accepted & advertised', class: '35' },
  since: '2024',
  // Testimonials page, menu links and home-page reviews. Hidden until real reviews are
  // added in the admin; set to true to bring them all back (the code is kept).
  showTestimonials: false,

  hours: '[Mon–Sat, 10:00–19:00]',
  // Promises shown to buyers, as confirmed by the business.
  replyWithin: '3 hours',
  dispatchDays: 'Depends on availability & location',
  minOrder: '1–2 boxes',
  paymentTerms: 'As agreed on your quote',
  contactPerson: 'Shashi Singh',
  designation: 'Proprietor',
  // Exactly as on the GST registration certificate (Form REG-06, principal place of business).
  addressLine: 'Shop No. 34, Ground Floor, Suchitra Complex, Dr Ambedkar Marg',
  cityLine: 'Ghaziabad, Uttar Pradesh 201001, India',
  shortAddress: 'Suchitra Complex, Dr Ambedkar Marg, Ghaziabad, UP 201001',
  mapsHref:
    'https://www.google.com/maps/place/Suchita+Complex/@28.6637147,77.4342561,17z/data=!4m6!3m5!1s0x390cf1c8f342b2fb:0xc9458a7562f9afae!8m2!3d28.663554!4d77.4342531!16s%2Fg%2F11r8n9cxk',
  mapsEmbed: 'https://www.google.com/maps?q=28.663554,77.4342531&z=17&output=embed',
  proprietor: 'Shashi Singh',
  proprietorMessage: 'A product may take a little longer to reach you, but we never compromise on quality or quantity.',
  // Brand line, mission, vision, values and philosophy, as supplied by the business.
  brandLine: 'Your Trusted Partner in Healthcare',
  mission: 'To deliver authentic, high-quality medical products through reliable distribution, ethical business practices, competitive pricing, and exceptional customer service.',
  vision: 'To become a leading and trusted name in the healthcare industry by delivering quality medical products and innovative healthcare solutions, contributing to a healthier and better society.',
  philosophy: 'Healthcare is not just a business; it is a responsibility. We believe that every medical product we supply contributes to someone’s health, safety, and well-being.',
  values: [
    { name: 'Quality', text: 'Delivering genuine, safe, and reliable medical products.' },
    { name: 'Integrity', text: 'Conducting business with honesty and transparency.' },
    { name: 'Trust', text: 'Building long-term relationships with customers and suppliers.' },
    { name: 'Customer satisfaction', text: 'Understanding and fulfilling healthcare needs.' },
    { name: 'Affordability', text: 'Making quality medical products accessible at competitive prices.' },
    { name: 'Commitment', text: 'Supporting healthcare professionals in delivering better patient care.' },
    { name: 'Growth', text: 'Continuously improving and expanding our healthcare services.' },
  ],
  // People behind the business, shown on the About page.
  team: [
    {
      name: 'Shashi Singh',
      role: 'Proprietor',
      experience: '15 years in pharma marketing',
      text: 'Shashi has spent 15 years in pharmaceutical marketing and runs Nirmal Lifecare on one rule: genuine quality and full quantity, with no compromise, even if that means a product takes a little longer to arrive.',
    },
    {
      name: 'Ashok Kumar',
      role: 'Manufacturing & quality',
      experience: '15 years in pharma manufacturing',
      text: 'Ashok brings 15 years of experience in pharmaceutical manufacturing. He knows how medicines are made and what to check, so every product we supply meets the standard our buyers expect.',
    },
  ],
  intro:
    'Nirmal Lifecare is a licensed pharmaceutical wholesaler and distributor based in Ghaziabad, Uttar Pradesh. Registered in 2024 and holding Form 20B and 21B wholesale drug licences, we supply tablets, capsules, injections and speciality medicines to pharmacies, hospitals, clinics and distributors.',
  // Developer credit in the footer.
  credit: {
    name: 'Manmeet',
    phone: '+91 9108907342',
    phoneHref: 'tel:+919108907342',
  },
  socials: {
    facebook: '#',
    linkedin: '#',
  },
  // Shown on the home page "Welcome" panel (keep to a multiple of 3 for the grid).
  facts: [
    { label: 'Nature of business', value: 'Pharma wholesale & distribution' },
    { label: 'Legal status', value: 'Proprietorship' },
    { label: 'Drug licence · Form 20B', value: 'Licensed ✓' },
    { label: 'Drug licence · Form 21B', value: 'Licensed ✓' },
    { label: 'GST', value: 'Registered ✓' },
    { label: 'MSME (Udyam)', value: 'Registered ✓' },
  ],
  // Trust badges shown instead of full registration numbers.
  credentials: ['Drug licence 20B & 21B', 'GST registered', 'MSME (Udyam) registered', 'Trade mark applied'],
  // Credentials band on the home page. Numeric values animate as counters.
  stats: [
    { value: '2024', label: 'Registered in Ghaziabad' },
    { value: '20B · 21B', label: 'Wholesale drug licences' },
    { value: 'GST', label: 'Registered business' },
    { value: 'MSME', label: 'Udyam-registered enterprise' },
  ] as { value: string | number; suffix?: string; label: string }[],
}
