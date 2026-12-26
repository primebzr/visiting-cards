// Design presets (matching the four sample mockups) + sample content to start from
export const THEMES = {
  legal:  { label: 'Black & Gold',  primary: '#c9a14a', dark: '#17140f', mode: 'dark', actions: 'dark',  brandIcon: 'scale',
            hero1: '#2a2318', tile: '#f4ead8', page: '#fbf8f1', line: '#e7dcc6', accentInk: '#8a6a24' },
  blood:  { label: 'Red & White',   primary: '#d61f26', dark: '#9b1218', mode: 'light', actions: 'soft', brandIcon: 'droplet' },
  dental: { label: 'Fresh Blue',    primary: '#0d4fa3', dark: '#082d63', mode: 'light', actions: 'white', brandIcon: 'tooth' },
  tech:   { label: 'Navy Tech',     primary: '#0b3a8f', dark: '#061f52', mode: 'light', actions: 'solid', brandIcon: 'laptop' },
  gym:    { label: 'Black & Red',   primary: '#e11d48', dark: '#0f0f12', mode: 'dark', actions: 'dark',  brandIcon: 'dumbbell',
            hero1: '#2b0d15', tile: '#f6eef0', page: '#faf7f8', line: '#eadde1', accentInk: '#be123c' },
  salon:  { label: 'Rose Pink',     primary: '#db2777', dark: '#831843', mode: 'light', actions: 'soft', brandIcon: 'scissors' },
  food:   { label: 'Warm Orange',   primary: '#ea580c', dark: '#7c2d12', mode: 'light', actions: 'solid', brandIcon: 'utensils' },
  jewel:  { label: 'Maroon & Gold', primary: '#c9a24a', dark: '#4a0d1f', mode: 'dark', actions: 'dark',  brandIcon: 'gem',
            hero1: '#6b1530', tile: '#f7ecd9', page: '#fdf8f0', line: '#ecdcc0', accentInk: '#8a5a14' },
  green:  { label: 'Nature Green',  primary: '#12814d', dark: '#0a4d2e', mode: 'light', actions: 'solid', brandIcon: 'house' },
  edu:    { label: 'Royal Purple',  primary: '#6d28d9', dark: '#3b0764', mode: 'light', actions: 'white', brandIcon: 'graduation' },
  custom: { label: 'Custom colour', primary: '#7c3aed', dark: '', mode: 'light', actions: 'solid', brandIcon: 'star' },
}

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')
const lum = h => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 }

// CSS variables for a card
export function themeVars(card) {
  const t = THEMES[card.theme] || THEMES.tech
  const p = /^#[0-9a-f]{6}$/i.test(card.primary || '') ? card.primary : t.primary
  const darkMode = t.mode === 'dark'
  const dark = darkMode ? t.dark : p.toLowerCase() === t.primary ? t.dark : mix(p, '#000000', 0.45)
  return {
    '--p': p, '--dk': dark, '--on-p': lum(p) > 0.6 ? '#17140f' : '#ffffff',
    '--tile': t.tile || mix(p, '#ffffff', 0.9),
    '--page': t.page || mix(p, '#ffffff', 0.965),
    '--line': t.line || mix(p, '#ffffff', 0.82),
    '--ink': darkMode ? '#17140f' : mix(dark, '#000000', 0.35),
    '--hero1': t.hero1 || mix(dark, '#ffffff', 0.1),     // dark hero gradient start
    '--acc-ink': t.accentInk || mix(p, '#000000', 0.25), // readable accent text on light background
    '--strong': darkMode ? dark : p,                     // share / submit buttons
    '--svc': darkMode ? dark : p,                        // service tile icons
    '--pbtn': darkMode ? p : '#ffffff',                  // promo banner button
    '--pbtn-ink': darkMode ? (lum(p) > 0.6 ? dark : '#ffffff') : p,
  }
}
// the card's colours; the header icon is the card's own business icon when it has one (set from its business type)
export const themeOf = card => { const t = THEMES[card.theme] || THEMES.tech; return card.brandIcon ? { ...t, brandIcon: card.brandIcon } : t }

export const ACTIONS = {
  call: 'Call', whatsapp: 'WhatsApp', email: 'Email', location: 'Location',
  website: 'Website', booking: 'Booking (uses button below)', save: 'Save Contact', share: 'Share',
}

// an unknown / removed theme name falls back to 'tech' (it must never break the page)
export const emptyCard = (want = 'tech') => { const theme = THEMES[want] ? want : 'tech'; return {
  offerType: 'services', theme, primary: THEMES[theme].primary, verified: false,
  name: '', title: '', qualification: '', business: '', tagline: '', headline: '', footer: '',
  phone: '', whatsapp: '', email: '', website: '', address: '', mapUrl: '', about: '',
  actions: ['call', 'whatsapp', 'email', 'location'], services: [],
  ctaLabel: 'Contact Now', ctaType: 'contact', ctaUrl: '', promoTitle: '', promoButton: 'Contact Now',
  rating: '', reviewCount: '', instagram: '', facebook: '', youtube: '', linkedin: '', twitter: '',
}}

export const SAMPLES = {
  legal: {
    name: 'Adv. Aman Sharma', title: 'Lawyer & Legal Consultant', qualification: 'LL.B, LL.M', business: 'Adv. Aman Sharma',
    tagline: 'Justice. Support. Solution.', headline: 'Your Legal Partner for a Better Tomorrow', footer: 'Law · Trust · Support',
    phone: '+91 73030 96921', whatsapp: '917303096921', email: 'aman@example.com', address: 'District Court, Delhi',
    about: 'Experienced advocate with a commitment to justice. 10+ years of practice in civil, criminal, family and corporate matters.',
    actions: ['call', 'whatsapp', 'email', 'location'], ctaLabel: 'Consult Now', ctaType: 'contact',
    promoTitle: 'Get Expert Legal Advice', promoButton: 'Contact Now',
    services: [['gavel', 'Criminal Law'], ['landmark', 'Civil Law'], ['users', 'Family Law'], ['briefcase', 'Corporate Law'], ['house', 'Property Law'], ['comments', 'Legal Advice']],
  },
  blood: {
    name: 'Priya Verma', title: 'Blood Bank Technician', business: 'City Blood Bank', tagline: 'Donate Blood. Save Lives.',
    footer: 'Together, we can save lives', phone: '+91 73030 96921', whatsapp: '917303096921', email: 'citybloodbank@example.com',
    address: 'Rohini, Delhi', about: 'Dedicated to safe blood and better healthcare. Available 24x7 for emergency blood requirements.',
    actions: ['call', 'booking', 'whatsapp', 'location'], ctaLabel: 'Donate Blood Now', ctaType: 'contact',
    promoTitle: 'Be a Life Saver - Donate Blood', promoButton: 'Donate Now',
    services: [['droplet', 'Blood Donation'], ['microscope', 'Blood Testing'], ['flask', 'Blood Storage'], ['heart-pulse', 'Thalassemia Support']],
  },
  dental: {
    name: 'Dr. Neha Sharma', title: 'Dental Surgeon', qualification: 'BDS, MDS (Orthodontics)', business: 'Smile Care Dental Clinic',
    tagline: 'Healthy Smile. Happy You.', headline: 'Your Smile Our Priority', footer: 'Smile Brighter, Live Healthier',
    phone: '+91 73030 96921', whatsapp: '917303096921', email: 'smilecare@example.com', address: 'Uttam Nagar, Delhi',
    about: 'Painless, modern dental care for the whole family with the latest equipment and sterilisation standards.',
    actions: ['call', 'whatsapp', 'booking', 'location'], ctaLabel: 'Book Appointment', ctaType: 'contact', rating: '4.9', reviewCount: '120+',
    promoTitle: 'Free Dental Check-up This Month', promoButton: 'Book Now',
    services: [['tooth', 'Teeth Cleaning'], ['teeth', 'Braces'], ['teeth-open', 'Implants'], ['tooth', 'Root Canal']],
  },
  tech: {
    name: 'Vikas Kumar', title: 'PC & Laptop Repair Technician', business: 'Vikas Kumar', tagline: 'Repair · Upgrade · Support',
    footer: 'Your Tech, Our Support', phone: '+91 73030 96921', whatsapp: '917303096921', email: 'vikas@example.com',
    address: 'Vikas Nagar, Delhi', about: 'Expert in laptop & PC repair with 5+ years of experience. Chip level & card level repair, upgrades and maintenance.',
    actions: ['call', 'whatsapp', 'email', 'location'], ctaLabel: 'Book Repair Service', ctaType: 'contact',
    promoTitle: 'Fast Repair. Better Performance.', promoButton: 'Contact Now',
    services: [['laptop', 'Laptop Repair'], ['desktop', 'PC Repair'], ['microchip', 'Chip Level Repair'], ['gear', 'Upgrade & Maintenance'], ['headphones', 'Accessories (Sale)'], ['print', 'Printing Services']],
  },
  gym: {
    name: 'Rohit Singh', title: 'Certified Fitness Trainer', business: 'Iron Core Gym', tagline: 'Train Hard. Stay Strong.',
    headline: 'Transform Your Body in 90 Days', footer: 'Fitness · Strength · Discipline', phone: '+91 73030 96921', whatsapp: '917303096921',
    email: 'ironcore@example.com', address: 'Dwarka, Delhi', about: 'Certified trainer with 8+ years of experience in strength training, fat loss and body transformation.',
    actions: ['call', 'whatsapp', 'booking', 'location'], ctaLabel: 'Join Now', ctaType: 'contact', promoTitle: 'First Week Free Trial', promoButton: 'Start Today',
    services: [['dumbbell', 'Weight Training'], ['bolt', 'HIIT Workouts'], ['heart-pulse', 'Cardio'], ['utensils', 'Diet Plans'], ['users', 'Group Classes'], ['star', 'Personal Training']],
  },
  salon: {
    name: 'Anjali Mehra', title: 'Beauty & Hair Expert', business: 'Glow Beauty Salon', tagline: 'Look Good. Feel Great.',
    headline: 'Your Beauty, Our Passion', footer: 'Beauty · Care · Confidence', phone: '+91 73030 96921', whatsapp: '917303096921',
    email: 'glowsalon@example.com', address: 'Lajpat Nagar, Delhi', about: 'Professional hair, skin and bridal makeup services with premium products in a hygienic space.',
    actions: ['call', 'whatsapp', 'booking', 'location'], ctaLabel: 'Book Appointment', ctaType: 'contact', rating: '4.8', reviewCount: '200+',
    promoTitle: 'Bridal Packages Available', promoButton: 'Enquire Now',
    services: [['scissors', 'Hair Styling'], ['spa', 'Facial & Spa'], ['paintbrush', 'Bridal Makeup'], ['star', 'Nail Art']],
  },
  food: {
    name: 'Chef Arjun Rao', title: 'Head Chef & Owner', business: 'Spice Garden', tagline: 'Taste the Tradition',
    footer: 'Fresh · Tasty · Homemade', phone: '+91 73030 96921', whatsapp: '917303096921', email: 'spicegarden@example.com',
    address: 'Connaught Place, Delhi', about: 'Authentic North & South Indian food made fresh every day. Dine in, take away or get it delivered hot.',
    actions: ['call', 'whatsapp', 'booking', 'location'], ctaLabel: 'Order Now', ctaType: 'contact', promoTitle: 'Flat 20% Off on First Order', promoButton: 'Order Now',
    services: [['utensils', 'Dine In'], ['truck', 'Home Delivery'], ['calendar', 'Party Orders'], ['star', "Chef's Special"]],
  },
  green: {
    name: 'Sanjay Gupta', title: 'Property Consultant', business: 'Gupta Estates', tagline: 'Find Your Dream Home',
    footer: 'Trust · Transparency · Home', phone: '+91 73030 96921', whatsapp: '917303096921', email: 'guptaestates@example.com',
    address: 'Noida Sector 62', about: '15+ years helping families buy, sell and rent the right property with complete paperwork support.',
    actions: ['call', 'whatsapp', 'email', 'location'], ctaLabel: 'Schedule a Site Visit', ctaType: 'contact', promoTitle: 'New Launch: 2 & 3 BHK Flats', promoButton: 'Know More',
    services: [['house', 'Buy Property'], ['key', 'Rent / Lease'], ['building', 'Commercial'], ['chart', 'Investment Advice']],
  },
  edu: {
    name: 'Prof. Meera Iyer', title: 'Maths & Science Tutor', business: 'Bright Minds Academy', tagline: 'Learn. Grow. Succeed.',
    headline: 'Shaping Bright Futures', footer: 'Learn · Grow · Succeed', phone: '+91 73030 96921', whatsapp: '917303096921',
    email: 'brightminds@example.com', address: 'Rajouri Garden, Delhi', about: 'Small batches, personal attention and proven results for Class 6-12 and competitive exams.',
    actions: ['call', 'whatsapp', 'booking', 'location'], ctaLabel: 'Book Free Demo Class', ctaType: 'contact', rating: '4.9', reviewCount: '300+',
    promoTitle: 'Admissions Open 2027', promoButton: 'Enroll Now',
    services: [['graduation', 'Class 6-12 Tuition'], ['book', 'Board Exam Prep'], ['code', 'Coding for Kids'], ['star', 'Olympiad Training']],
  },
}

export function sampleFor(theme) {
  const s = SAMPLES[theme] || SAMPLES.tech
  return { ...s, services: s.services.map(([icon, title]) => ({ icon, title, desc: '' })) }
}
