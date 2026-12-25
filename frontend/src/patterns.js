// A design pattern for each kind of business (on the printed NFC card and the digital card's top part),
// so a doctor's card, a jeweller's card and a gym's card each look like their own trade - colours still come from the theme.
// Drawn in patterns.css. card.pattern can pick one by hand ('none' = no pattern).
import './patterns.css'

export const PATTERNS = {
  frame: 'Classic frame', ecg: 'Heartbeat line', bubbles: 'Bubbles', circuit: 'Circuit', stripes: 'Sport stripes', floral: 'Flowers',
  dots: 'Dots', mandala: 'Mandala', leaves: 'Leaves', ruled: 'Notebook lines', confetti: 'Confetti', speed: 'Speed lines',
  hex: 'Nuts & bolts', skyline: 'City skyline', diamonds: 'Diamonds', none: 'No pattern',
}

const BY_GROUP = { health: 'ecg', beauty: 'floral', fitness: 'stripes', education: 'ruled', professional: 'frame', home: 'hex',
  events: 'confetti', realestate: 'skyline', auto: 'speed', food: 'dots', shop: 'diamonds', agri: 'leaves' }

const BY_TYPE = {
  dentist: 'bubbles', eye: 'bubbles', ayurveda: 'leaves', diet: 'leaves', vet: 'leaves', homeo: 'leaves', counsellor: 'floral', pharmacy: 'diamonds', optical: 'bubbles',
  yoga: 'floral', dance: 'confetti', swimming: 'bubbles',
  'computer-class': 'circuit', 'music-class': 'confetti', 'art-class': 'confetti', driving: 'speed', playschool: 'confetti',
  astrologer: 'mandala', pandit: 'mandala', it: 'circuit', marketing: 'circuit', printing: 'dots',
  ro: 'bubbles', cleaning: 'bubbles', laundry: 'bubbles', pest: 'leaves', cctv: 'circuit', solar: 'circuit', interior: 'skyline', architect: 'skyline',
  contractor: 'skyline', tailor: 'floral', 'mobile-repair': 'circuit', 'laptop-repair': 'circuit', security: 'frame', maid: 'bubbles',
  photographer: 'frame', caterer: 'dots', travel: 'speed', taxi: 'speed', tours: 'speed', packers: 'speed', courier: 'speed',
  hotel: 'mandala', banquet: 'mandala', pg: 'skyline',
  'car-wash': 'bubbles',
  jewellery: 'mandala', artificial: 'mandala', saree: 'mandala', handicrafts: 'mandala', 'mobile-shop': 'circuit', electronics: 'circuit', 'computer-shop': 'circuit',
  hardware: 'hex', electrical: 'circuit', sanitary: 'hex', 'building-material': 'hex', 'paint-shop': 'confetti', stationery: 'ruled', books: 'ruled',
  gifts: 'confetti', toys: 'confetti', cosmetics: 'floral', 'sports-shop': 'stripes', 'cycle-shop': 'speed', 'pet-shop': 'leaves', nursery: 'leaves',
  organic: 'leaves', fruits: 'leaves', dryfruits: 'dots', 'water-supply': 'bubbles', dairy: 'bubbles', watch: 'frame', furniture: 'frame',
  tractor: 'leaves', seeds: 'leaves', manufacturer: 'hex', scrap: 'hex',
}
// group of each business type (kept here so the card pages do not load the whole business list)
const GROUP_OF = {}
Object.entries({
  health: 'doctor dentist eye child-dr gyno ortho physio skin ent homeo ayurveda lab bloodbank hospital diet counsellor vet nursing pharmacy optical',
  beauty: 'salon mens-salon spa makeup mehndi nails tattoo', fitness: 'gym yoga trainer dance martial swimming sports',
  education: 'tuition coaching school playschool computer-class english music-class art-class driving library',
  professional: 'lawyer ca tax insurance loan consultant documents astrologer pandit placement marketing it printing',
  home: 'electrician plumber carpenter painter ac-repair appliance ro pest cleaning cctv solar interior architect contractor laundry tailor mobile-repair laptop-repair maid security',
  events: 'photographer events caterer dj decorator travel taxi tours packers courier', realestate: 'property builder pg hotel banquet',
  auto: 'car-service bike-service car-wash driving-cab car-dealer bike-showroom auto-parts tyres',
  food: 'restaurant cafe bakery sweets fastfood tiffin juice icecream dhaba pizza',
  shop: 'grocery fruits dairy meat clothing saree kidswear footwear jewellery artificial watch mobile-shop electronics computer-shop furniture mattress hardware electrical paint-shop sanitary building-material stationery books gifts toys cosmetics sports-shop cycle-shop pet-shop nursery kitchenware home-decor bags handicrafts organic dryfruits water-supply gas wholesale',
  agri: 'seeds tractor manufacturer scrap',
}).forEach(([g, keys]) => keys.split(' ').forEach(k => { GROUP_OF[k] = g }))

// cards made before business types: by their colour theme
const BY_THEME = { legal: 'frame', blood: 'ecg', dental: 'bubbles', tech: 'circuit', gym: 'stripes', salon: 'floral', food: 'dots',
  jewel: 'mandala', green: 'leaves', edu: 'ruled' }

export function patternOf(card) {
  if (card.pattern && PATTERNS[card.pattern]) return card.pattern
  const t = card.businessType
  return BY_TYPE[t] || BY_GROUP[GROUP_OF[t]] || BY_THEME[card.theme] || 'none'
}
