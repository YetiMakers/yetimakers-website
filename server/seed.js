// First-run content. After that, everything here is edited in the admin panel, not in this file.
export const settings = {
  company: 'YetiMakers',
  heroTitle: 'Websites and software, made in Kathmandu.',
  heroIntro: 'We design, build and look after websites, business systems and apps for companies that want them done properly.',
  metaDescription: 'YetiMakers is a website and software company in Kathmandu. We design, build and look after websites, business systems and apps.',
  websitesTitle: 'Websites people trust',
  websitesText: 'Your customers look you up on their phone before they call or visit. We make sure they find a clear, fast website with your services, prices, photos and a simple way to reach you.',
  email: 'madhu.kunwar.2060@gmail.com',
  phone: '+977 984-0041794',
  whatsapp: '9779840041794',
  address: 'Koteshwor, Kathmandu',
  showSamples: true,
  services: [
    { title: 'New websites', text: 'A modern site with your services, prices, photos, opening hours and a map, written so customers understand it in seconds.' },
    { title: 'Website makeovers', text: 'Old, slow or hard to read on a phone? We redesign it and move your content across.' },
    { title: 'Bookings, enquiries and orders', text: 'Table bookings, appointment requests, enquiry forms and product lists that customers can use straight from their phone.' },
    { title: 'Get found locally', text: 'Google Business Profile setup, local search basics and click-to-call buttons, so nearby customers can reach you fast.' },
    { title: 'Business systems and apps', text: 'Software for the way your company really works: stock, cash, approvals, bills and reports, on the phones your team already carries.' },
    { title: 'Care and maintenance', text: 'Updates, backups, security checks and small content changes every month. Send us a message and we handle it.' },
  ],
  // First line: who it is for. Every line after that is one thing included.
  packages: [
    { title: 'Starter site', text: 'For new or small businesses that need to look professional online.\n1 to 3 pages\nWorks on phones, tablets and computers\nContact form, click-to-call and map\nBasic Google setup' },
    { title: 'Business site', text: 'For established businesses that want more customers from their website.\nUp to 8 pages\nMenu, services or product pages\nBooking or enquiry forms\nPhoto gallery\nGoogle Business Profile setup' },
    { title: 'Custom software', text: 'For companies that have outgrown paper and spreadsheets.\nBuilt around how you work\nPhone app and office screens\nLogins and approvals for each person\nReports you can download' },
    { title: 'Care plan', text: 'For a site we built, or one you already have.\nHosting checks and backups\nSecurity and software updates\nSmall text and photo changes\nHelp by email or phone' },
  ],
  steps: [
    { title: 'Free chat', text: 'A 15-minute call about your business, your customers and what you need.' },
    { title: 'Clear quote', text: 'A fixed price and timeline in writing. No hidden costs.' },
    { title: 'We build it', text: 'You send photos and details. We write, design and build, and you review it before launch.' },
    { title: 'Launch and care', text: 'We put it live and, on a care plan, keep it updated and safe every month.' },
  ],
  faqs: [
    { title: 'I am not technical. Is that a problem?', text: 'Not at all. We explain everything in plain language and handle the technical side, including your domain name and hosting.' },
    { title: 'How long does a website take?', text: 'A starter site usually takes 1 to 2 weeks once we have your details and photos. A business site takes 2 to 4 weeks.' },
    { title: 'What will it cost?', text: 'It depends on the pages and features you need. After a free chat you get a fixed price in writing before any work starts.' },
    { title: 'Can I update the website myself?', text: 'Yes, if you would like to. Or send us a message on a care plan and we will make the change for you.' },
    { title: 'I already have a website. Can you help?', text: 'Yes. We can give it a makeover, speed it up, or simply look after it.' },
  ],
};

export const apps = [
  {
    slug: 'construction-erp', name: 'Construction ERP', category: 'Business system', status: 'available', scene: 'construction', version: '1.5.1', published: 1, featured: 1,
    tagline: 'Every site, every rupee, one set of books.',
    summary: 'Storekeepers record deliveries, labour and petty cash on their phone, even with no signal. A second person checks each entry before it reaches the accounts.',
    description: 'A phone app for building sites and a full accounting system for the office, for contractors in Nepal and India. It works in Nepali, Hindi and English. Behind the app is ERPNext, so an approved delivery, wage sheet or client bill becomes a normal accounting entry without anyone typing it again.',
    features: [
      { title: 'Materials', text: 'Goods received, issued, counted and corrected from the phone, with a challan photo and location on each entry.' },
      { title: 'Petty cash', text: 'Head office sends cash to a site. Each expense carries a bill photo and is checked by an engineer.' },
      { title: 'Labour and wages', text: 'A daily muster roll with crew photo. Wages are worked out from checked days only.' },
      { title: 'Running bills', text: 'The next client bill comes from approved work, with retention, advance recovery, VAT or GST and TDS worked out.' },
      { title: 'Machines and diesel', text: 'Meter readings, diesel and breakdowns, with a warning when a machine burns more than its norm.' },
      { title: 'Subcontractors', text: 'Work orders at agreed rates, and bills prepared from measured work.' },
      { title: 'Tenders and guarantees', text: 'Every tender in one list, and reminders 30 and 7 days before a bank guarantee expires.' },
      { title: 'Owner dashboard', text: 'Cost against budget, site cash and money owed for every site, with the alerts that need attention first.' },
    ],
    images: [
      { src: '/products/erp-dashboard.webp', alt: 'Owner dashboard: money clients owe, tower progress and items that need attention' },
      { src: '/products/erp-new-entry.webp', alt: 'New entry form where a storekeeper records material received on site' },
    ],
  },
  {
    // Nothing about this product has been confirmed yet, so the site only says that it is being built.
    slug: 'archery', name: 'Archery', category: 'App', status: 'building', scene: 'archery', version: '', published: 1, featured: 1,
    tagline: 'Our archery app is on the workbench.',
    summary: 'We are building it now. Details and screenshots will be published here. Ask us if you would like to hear about it first.',
    description: '', features: [], images: [],
  },
];
