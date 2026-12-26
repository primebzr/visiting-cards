import { THEMES } from './themes.js'
// Business types a customer picks when creating a card. Picking one fills in the theme, icons, title, buttons,
// wording and a starter list of services / products - the customer can change everything afterwards.

// Defaults shared by every business in a group
export const GROUPS = {
  health: { label: 'Health & Medical', icon: 'stethoscope', kind: 'services', theme: 'dental', cta: 'Book Appointment', tagline: 'Your Health, Our Care',
    about: 'We give honest advice and caring treatment to every patient.' },
  beauty: { label: 'Beauty & Wellness', icon: 'spa', kind: 'services', theme: 'salon', cta: 'Book Appointment', tagline: 'Look Good. Feel Great.',
    about: 'We use quality products and follow strict hygiene for every client.' },
  fitness: { label: 'Fitness & Sports', icon: 'dumbbell', kind: 'services', theme: 'gym', cta: 'Join Now', tagline: 'Train Hard. Stay Strong.',
    about: 'We help people of every age get fit with proper guidance.' },
  education: { label: 'Education & Classes', icon: 'graduation', kind: 'services', theme: 'edu', cta: 'Book Free Demo Class', tagline: 'Learn. Grow. Succeed.',
    about: 'Small batches and personal attention help every student do better.' },
  professional: { label: 'Professional Services', icon: 'briefcase', kind: 'services', theme: 'legal', cta: 'Book Consultation', tagline: 'Trusted Advice. Real Results.',
    about: 'We handle your work honestly, on time and with full paperwork support.' },
  home: { label: 'Home & Repair Services', icon: 'wrench', kind: 'services', theme: 'tech', cta: 'Book a Visit', tagline: 'Quick Service. Honest Price.',
    about: 'Our trained team reaches you quickly and fixes the problem properly.' },
  events: { label: 'Events, Media & Travel', icon: 'calendar', kind: 'services', theme: 'salon', cta: 'Check Availability', tagline: 'Making Every Moment Special',
    about: 'We plan every detail so you can enjoy your special day stress-free.' },
  realestate: { label: 'Real Estate & Stay', icon: 'house', kind: 'services', theme: 'green', cta: 'Schedule a Visit', tagline: 'Find Your Perfect Place',
    about: 'We help you find the right place with complete paperwork support.' },
  auto: { label: 'Automobile', icon: 'car', kind: 'services', theme: 'gym', cta: 'Book Service', tagline: 'Your Vehicle, Our Responsibility',
    about: 'Skilled mechanics and genuine parts keep your vehicle running smoothly.' },
  food: { label: 'Food & Restaurants', icon: 'utensils', kind: 'services', theme: 'food', cta: 'Order Now', tagline: 'Fresh. Tasty. Homemade.',
    about: 'Fresh food made every day with quality ingredients and lots of love.' },
  shop: { label: 'Shops & Retail', icon: 'store', kind: 'services', theme: 'green', cta: 'Visit Our Shop', tagline: 'Honest Service. Best Prices.',
    about: 'Friendly service, honest advice and quick home delivery for every customer.' },
  agri: { label: 'Agriculture & Industry', icon: 'tractor', kind: 'services', theme: 'green', cta: 'Get a Quote', tagline: 'Quality You Can Rely On',
    about: 'We serve farmers and businesses with honest work at fair rates.' },
}

// [key, label, group, icon, default title, starter items 'icon:Title' (| separated), theme override, kind override]
const LIST = [
  // health & medical
  ['doctor', 'General Physician / Clinic', 'health', 'stethoscope', 'General Physician', 'stethoscope:General Check-up|heart-pulse:BP & Sugar Check|syringe:Vaccination|notes-med:Medical Certificates|house:Home Visit'],
  ['dentist', 'Dentist / Dental Clinic', 'health', 'tooth', 'Dental Surgeon', 'tooth:Teeth Cleaning|teeth:Braces|teeth-open:Root Canal|tooth:Dental Implants|child:Kids Dentistry'],
  ['eye', 'Eye Specialist', 'health', 'eye', 'Eye Specialist', 'eye:Eye Check-up|glasses:Spectacles & Lenses|eye:Cataract Treatment|eye:Eye Infection Treatment|child:Kids Eye Check-up'],
  ['child-dr', 'Child Specialist', 'health', 'baby', 'Paediatrician', 'baby:Child Health Check|syringe:Vaccination|apple:Growth & Nutrition|baby:Newborn Care|heart-pulse:Fever & Cold Treatment'],
  ['gyno', 'Gynaecologist', 'health', 'heart', 'Gynaecologist', 'heart:Pregnancy Care|notes-med:Women\'s Health Check|baby:Delivery Care'],
  ['ortho', 'Orthopaedic Doctor', 'health', 'bone', 'Orthopaedic Surgeon', 'bone:Joint Pain Treatment|bone:Fracture Care|run:Sports Injury|bone:Back & Spine Pain|heart-pulse:Arthritis Care'],
  ['physio', 'Physiotherapist', 'health', 'run', 'Physiotherapist', 'run:Back & Neck Pain|bone:Knee Pain Therapy|wheelchair:Post-Surgery Recovery|run:Sports Injury Rehab|house:Home Physiotherapy'],
  ['skin', 'Skin & Hair Clinic', 'health', 'sparkle', 'Dermatologist', 'sparkle:Acne Treatment|spa:Hair Fall Treatment|sparkle:Skin Glow Therapy|sparkle:Pigmentation Treatment|hand-medical:Skin Allergy & Infection'],
  ['ent', 'ENT Specialist', 'health', 'headphones', 'ENT Specialist', 'headphones:Ear Check-up|notes-med:Nose & Throat Care|headphones:Hearing Test|comments:Sinus Treatment|mic:Voice & Throat Problems'],
  ['homeo', 'Homeopathy Clinic', 'health', 'pills', 'Homeopathic Doctor', 'pills:Long-term Illness Care|leaf:Allergy Treatment|child:Kids Care|sparkle:Skin & Hair Problems|heart:Women\'s Health'],
  ['ayurveda', 'Ayurveda Clinic', 'health', 'leaf', 'Ayurvedic Doctor', 'leaf:Panchakarma|spa:Body Detox|leaf:Herbal Treatment|spa:Abhyanga Massage|leaf:Diet & Lifestyle Advice', 'green'],
  ['lab', 'Pathology Lab', 'health', 'microscope', 'Diagnostic Centre', 'vial:Blood Test|vial:Thyroid Test|notes-med:Full Body Check-up|house:Home Sample Collection|vial:Diabetes Profile', 'blood'],
  ['bloodbank', 'Blood Bank', 'health', 'droplet', 'Blood Bank', 'droplet:Blood Donation|microscope:Blood Testing|flask:Blood Storage|heart-pulse:Thalassemia Support|calendar:Blood Donation Camps', 'blood'],
  ['hospital', 'Hospital / Nursing Home', 'health', 'kit-medical', 'Multi-speciality Hospital', 'kit-medical:24x7 Emergency|bed:Admission & Surgery|xray:X-Ray & Scans|stethoscope:OPD Consultation', 'blood'],
  ['diet', 'Dietitian / Nutritionist', 'health', 'apple', 'Dietitian', 'apple:Weight Loss Plan|apple:Diabetes Diet|dumbbell:Muscle Gain Diet|heart:PCOD & Thyroid Diet|child:Kids Nutrition', 'green'],
  ['counsellor', 'Counsellor / Psychologist', 'health', 'brain', 'Psychologist', 'brain:Stress & Anxiety Help|family:Family Counselling|target:Career Counselling|heart:Couple Counselling|child:Child & Teen Counselling', 'edu'],
  ['vet', 'Veterinary Doctor', 'health', 'paw', 'Veterinary Doctor', 'paw:Pet Check-up|syringe:Pet Vaccination|dog:Pet Grooming|kit-medical:Pet Surgery|bone:Pet Diet Advice', 'green'],
  ['nursing', 'Home Nursing / Elder Care', 'health', 'hands', 'Home Care Services', 'hands:Nurse at Home|wheelchair:Elder Care|syringe:Injection & Dressing|user-doctor:Post-Hospital Care|heart-pulse:Health Monitoring'],
  ['pharmacy', 'Medical Store / Pharmacy', 'health', 'medicine', 'Chemist & Druggist', 'medicine:Prescription Medicines|fast:Home Delivery of Medicines|heart-pulse:BP & Sugar Check|notes-med:Medicine Advice|heart-pulse:Health Devices', 'green'],
  ['optical', 'Optical Shop', 'health', 'glasses', 'Opticians', 'eye:Free Eye Testing|glasses:Spectacles Making|tools:Frame Repair & Fitting|eye:Contact Lens Fitting|glasses:Sunglasses', 'tech'],
  // beauty & wellness
  ['salon', 'Beauty Parlour / Salon', 'beauty', 'scissors', 'Beauty Expert', 'scissors:Haircut & Styling|spa:Facial|paintbrush:Bridal Makeup|sparkle:Waxing & Threading|spa:Hair Spa & Treatments'],
  ['mens-salon', 'Men\'s Salon', 'beauty', 'scissors', 'Hair Stylist', 'scissors:Haircut|scissors:Beard Styling|spa:Head Massage|sparkle:Hair Colour|spa:Facial & Cleanup', 'tech'],
  ['spa', 'Spa & Massage', 'beauty', 'spa', 'Spa Therapist', 'spa:Full Body Massage|spa:Foot Spa|leaf:Aroma Therapy', 'jewel'],
  ['makeup', 'Makeup Artist', 'beauty', 'paintbrush', 'Makeup Artist', 'paintbrush:Bridal Makeup|paintbrush:Party Makeup|sparkle:Hairstyling|camera:Photoshoot Makeup|sparkle:Engagement Makeup'],
  ['mehndi', 'Mehndi Artist', 'beauty', 'paintbrush', 'Mehndi Artist', 'paintbrush:Bridal Mehndi|paintbrush:Party Mehndi|sparkle:Arabic Designs|star:Festival Mehndi|baby:Kids Mehndi', 'food'],
  ['nails', 'Nail Studio', 'beauty', 'sparkle', 'Nail Artist', 'sparkle:Nail Extensions|paintbrush:Nail Art|sparkle:Manicure & Pedicure|sparkle:Gel Polish|spa:Nail Repair & Care'],
  ['tattoo', 'Tattoo Studio', 'beauty', 'pen', 'Tattoo Artist', 'pen:Custom Tattoo|pen:Name Tattoo|sparkle:Tattoo Cover-up|paintbrush:Couple Tattoo|spray:Tattoo Touch-up', 'gym'],
  // fitness & sports
  ['gym', 'Gym / Fitness Centre', 'fitness', 'dumbbell', 'Fitness Trainer', 'dumbbell:Weight Training|bolt:HIIT Workouts|heart-pulse:Cardio|users:Personal Training|heart:Diet Guidance'],
  ['yoga', 'Yoga Classes', 'fitness', 'yoga', 'Yoga Teacher', 'yoga:Morning Yoga|yoga:Weight Loss Yoga|spa:Meditation|heart:Prenatal Yoga|house:Yoga at Home', 'green'],
  ['trainer', 'Personal Trainer', 'fitness', 'run', 'Certified Personal Trainer', 'dumbbell:Home Workouts|apple:Diet Plans|run:Fat Loss Program|dumbbell:Strength Training|laptop:Online Coaching'],
  ['dance', 'Dance Classes', 'fitness', 'music', 'Dance Teacher', 'music:Bollywood Dance|music:Classical Dance|calendar:Wedding Choreography|music:Hip-Hop & Western|child:Kids Dance Batch', 'salon'],
  ['martial', 'Martial Arts / Karate', 'fitness', 'target', 'Karate Coach', 'target:Karate|target:Self Defence|child:Kids Batch'],
  ['swimming', 'Swimming Classes', 'fitness', 'swim', 'Swimming Coach', 'swim:Learn Swimming|swim:Kids Batch|swim:Advanced Training|heart:Ladies Batch|swim:Aqua Fitness', 'tech'],
  ['sports', 'Sports Academy', 'fitness', 'football', 'Sports Coach', 'football:Cricket Coaching|football:Football Coaching|run:Fitness Training|target:Badminton Coaching|calendar:Summer Camp'],
  // education
  ['tuition', 'Tuition Classes', 'education', 'book', 'Tutor', 'graduation:Class 6-12 Tuition|book:Board Exam Preparation|teacher:Doubt Classes|laptop:Online Tuition|calc:Maths Special Batch'],
  ['coaching', 'Coaching Institute', 'education', 'target', 'Coaching Institute', 'target:JEE / NEET Coaching|book:Competitive Exams|teacher:Test Series|comments:Doubt Sessions|graduation:Foundation Course'],
  ['school', 'School', 'education', 'school', 'School', 'school:Admissions Open|bus:School Transport|football:Sports & Activities|laptop:Smart Classes|book-open:Library & Labs'],
  ['playschool', 'Play School / Daycare', 'education', 'child', 'Play School', 'child:Play Group|child:Nursery & KG|hands:Daycare|palette:Activity Classes|bus:Pickup & Drop'],
  ['computer-class', 'Computer Classes', 'education', 'computer', 'Computer Institute', 'computer:Basic Computer|calc:Tally & GST|laptop-code:Coding Course|laptop-code:Web Designing|chart:Digital Marketing', 'tech'],
  ['english', 'Spoken English / Languages', 'education', 'language', 'Language Trainer', 'language:Spoken English|users:Interview Preparation|language:Foreign Languages|user-tie:Personality Development|passport:IELTS Preparation'],
  ['music-class', 'Music Classes', 'education', 'guitar', 'Music Teacher', 'guitar:Guitar|music:Keyboard|mic:Singing', 'jewel'],
  ['art-class', 'Art & Drawing Classes', 'education', 'palette', 'Art Teacher', 'palette:Drawing & Painting|pen:Sketching|child:Kids Art Batch|palette:Craft Classes|pen:Calligraphy', 'salon'],
  ['driving', 'Driving School', 'education', 'car', 'Driving Instructor', 'car:Car Driving|bike:Two-Wheeler Training|invoice:Licence Help|car-side:Refresher Course|user-tie:Ladies Special Batch', 'tech'],
  ['library', 'Library / Study Centre', 'education', 'book-open', 'Study Centre', 'book-open:Reading Seats|wifi:Free Wi-Fi|ac:AC Hall|news:Newspapers & Magazines|shield:CCTV & Safe Lockers'],
  // professional services
  ['lawyer', 'Lawyer / Advocate', 'professional', 'scale', 'Lawyer & Legal Consultant', 'gavel:Criminal Law|landmark:Civil Law|users:Family Law|house:Property Law|invoice:Legal Notice & Documents'],
  ['ca', 'Chartered Accountant', 'professional', 'calc', 'Chartered Accountant', 'calc:Income Tax Return|invoice:GST Filing|pie:Audit|briefcase:Company Registration|chart:Accounting & Bookkeeping', 'tech'],
  ['tax', 'Tax Consultant', 'professional', 'invoice', 'Tax Consultant', 'invoice:ITR Filing|invoice:GST Registration|calc:Accounting|invoice:TDS Returns|notes-med:Tax Notice Reply'],
  ['insurance', 'Insurance Agent', 'professional', 'shield-heart', 'Insurance Advisor', 'shield-heart:Life Insurance|kit-medical:Health Insurance|car:Vehicle Insurance|briefcase:Business Insurance|handshake:Claim Assistance', 'tech'],
  ['loan', 'Loan Agent / DSA', 'professional', 'bank', 'Loan Advisor', 'house:Home Loan|cash:Personal Loan|briefcase:Business Loan|car:Car Loan|house:Loan Against Property', 'green'],
  ['consultant', 'Business Consultant', 'professional', 'user-tie', 'Business Consultant', 'chart:Business Growth Plan|invoice:Registration & Licences|bullhorn:Marketing Advice'],
  ['documents', 'Notary / Document Services', 'professional', 'pen', 'Document Services', 'pen:Affidavit|invoice:Rent Agreement|passport:Passport & PAN Help|invoice:Aadhaar & Voter ID Help|print:Online Forms & Printouts'],
  ['astrologer', 'Astrologer', 'professional', 'star', 'Astrologer', 'star:Kundli Reading|om:Vastu Advice|gem:Gemstone Advice|heart:Marriage Matching|calendar:Muhurat Selection', 'jewel'],
  ['pandit', 'Pandit / Puja Services', 'professional', 'om', 'Pandit Ji', 'om:Griha Pravesh Puja|pray:Wedding Rituals|om:Havan & Katha|om:Graha Shanti Puja|pray:Online Puja', 'food'],
  ['placement', 'Placement Agency', 'professional', 'user-tie', 'Placement Consultant', 'user-tie:Job Placement|users:Staffing Services|teacher:Interview Training|laptop:Resume Writing|building:Campus Hiring', 'tech'],
  ['marketing', 'Digital Marketing Agency', 'professional', 'bullhorn', 'Digital Marketer', 'bullhorn:Social Media Marketing|laptop-code:Website Design|chart:Google Ads|star:Google Business Profile|video:Reels & Video Editing', 'edu'],
  ['it', 'Web / App Developer', 'professional', 'laptop-code', 'Software Developer', 'laptop-code:Website Development|mobile:Mobile Apps|cart:Online Store|code:Custom Software|shield:Maintenance & Support', 'tech'],
  ['printing', 'Printing Press', 'professional', 'print', 'Printing Services', 'print:Visiting Cards|news:Flex & Banners|gift:Wedding Cards|invoice:Letterheads & Bill Books|gift:Custom Printing', 'food'],
  // home & repair services
  ['electrician', 'Electrician', 'home', 'plug', 'Electrician', 'plug:House Wiring|fan:Fan & Light Fitting|bolt:Inverter Repair|bolt:MCB & DB Work|tools:Electrical Repair'],
  ['plumber', 'Plumber', 'home', 'tap', 'Plumber', 'tap:Leakage Repair|shower:Bathroom Fitting|water:Water Tank Work'],
  ['carpenter', 'Carpenter', 'home', 'hammer', 'Carpenter', 'hammer:Furniture Repair|door:Doors & Windows|kitchen:Modular Kitchen|sofa:Custom Furniture|tools:Lock & Hinge Repair', 'food'],
  ['painter', 'House Painter', 'home', 'roller', 'Painting Contractor', 'roller:Wall Painting|palette:Texture Design|chimney:Waterproofing|roller:Wood Polish|building:Exterior Painting', 'salon'],
  ['ac-repair', 'AC Repair & Service', 'home', 'ac', 'AC Technician', 'ac:AC Service|ac:Gas Filling|tools:AC Installation|ac:AC Repair|calendar:AMC Plans'],
  ['appliance', 'Home Appliance Repair', 'home', 'blender', 'Appliance Technician', 'blender:Washing Machine Repair|kitchen:Fridge Repair|tv:TV Repair|kitchen:Microwave Repair|water:Geyser Repair'],
  ['ro', 'RO Water Purifier Service', 'home', 'water', 'RO Technician', 'water:RO Service|tools:Filter Change|water:New RO Installation|calendar:AMC Plans|droplet:Water Quality Test'],
  ['pest', 'Pest Control', 'home', 'bug', 'Pest Control Services', 'bug:Cockroach Control|bug:Termite Treatment|spray:Mosquito Control|bed:Bed Bug Treatment|bug:Rodent Control', 'green'],
  ['cleaning', 'Home Cleaning', 'home', 'broom', 'Cleaning Services', 'broom:Full Home Cleaning|sofa:Sofa Cleaning|shower:Bathroom Cleaning|kitchen:Kitchen Deep Cleaning|water:Water Tank Cleaning', 'green'],
  ['cctv', 'CCTV & Security Systems', 'home', 'video', 'Security Systems', 'video:CCTV Installation|lock:Smart Locks|wifi:Wi-Fi Setup|lock:Video Door Phone|shield:Security Alarm'],
  ['solar', 'Solar Panel Installer', 'home', 'solar', 'Solar Energy Expert', 'solar:Home Solar Panels|bolt:Solar Inverter|tools:Maintenance', 'food'],
  ['interior', 'Interior Designer', 'home', 'ruler', 'Interior Designer', 'ruler:Home Interiors|kitchen:Modular Kitchen|sofa:Office Interiors|bed:Bedroom & Wardrobes|chimney:False Ceiling & Lighting', 'legal'],
  ['architect', 'Architect', 'home', 'compass', 'Architect', 'compass:House Design|building:Building Plans|ruler:3D Elevation|ruler:Interior Planning|helmet:Site Supervision', 'legal'],
  ['contractor', 'Building Contractor', 'home', 'bricks', 'Building Contractor', 'bricks:New Construction|hammer:Renovation|helmet:Turnkey Projects|bricks:Boundary Walls & Floors|ruler:Estimates & BOQ', 'food'],
  ['laundry', 'Laundry & Dry Clean', 'home', 'shirt', 'Laundry Services', 'shirt:Wash & Iron|sparkle:Dry Cleaning|fast:Pickup & Delivery|shirt:Steam Ironing|bed:Curtain & Blanket Cleaning'],
  ['tailor', 'Tailor / Boutique', 'home', 'scissors', 'Fashion Designer', 'scissors:Blouse Stitching|dress:Suits & Dresses|shirt:Alterations|shirt:Men\'s Tailoring|dress:Lehenga & Bridal Wear', 'salon'],
  ['mobile-repair', 'Mobile Repair', 'home', 'mobile', 'Mobile Technician', 'mobile:Screen Replacement|bolt:Battery Change|tools:Software Repair|plug:Charging Port Repair|water:Water Damage Repair'],
  ['laptop-repair', 'Computer & Laptop Repair', 'home', 'laptop', 'PC & Laptop Repair Technician', 'laptop:Laptop Repair|desktop:PC Repair|microchip:Chip Level Repair|gear:Upgrade & Maintenance|microchip:Data Recovery'],
  ['maid', 'Maid & Cook Services', 'home', 'kitchen', 'Home Staff Services', 'kitchen:Cook|broom:House Maid|baby:Baby Sitter|user-doctor:Patient Care Attendant|broom:Deep Cleaning Help', 'green'],
  ['security', 'Security Agency', 'home', 'shield', 'Security Services', 'shield:Security Guards|video:CCTV Monitoring|building:Society Security', 'legal'],
  // events, media & travel
  ['photographer', 'Photographer', 'events', 'camera', 'Photographer', 'camera:Wedding Photography|camera-retro:Pre-Wedding Shoot|video:Video Shooting|baby:Baby & Family Shoot|store:Product Photography', 'legal'],
  ['events', 'Event Planner', 'events', 'calendar', 'Event Planner', 'calendar:Wedding Planning|cake:Birthday Parties|bullhorn:Corporate Events|palette:Theme Decoration|mic:Anchoring & Entertainment'],
  ['caterer', 'Caterer', 'events', 'bowl', 'Catering Services', 'bowl:Wedding Catering|cake:Party Catering|kitchen:Live Counters|briefcase:Corporate Catering|utensils:Tiffin & Daily Meals', 'food'],
  ['dj', 'DJ & Sound', 'events', 'mic', 'DJ & Sound Services', 'mic:Wedding DJ|music:Party DJ|bolt:Lights & Sound|film:LED Wall & Projector|music:Dhol & Live Band', 'gym'],
  ['decorator', 'Tent House / Decorators', 'events', 'gift', 'Decoration Services', 'gift:Wedding Decoration|cake:Birthday Decoration|sofa:Tent & Furniture|star:Car Decoration|heart:Anniversary & Surprise Decor'],
  ['travel', 'Travel Agent', 'events', 'flight', 'Travel Agent', 'flight:Flight Tickets|beach:Holiday Packages|passport:Visa Help|hotel:Hotel Booking|bus:Train & Bus Tickets', 'tech'],
  ['taxi', 'Taxi / Cab Service', 'events', 'taxi', 'Cab Services', 'taxi:Local Rides|car-side:Outstation Trips|flight:Airport Drop|calendar:Wedding Car Booking|briefcase:Corporate Cab Service', 'food'],
  ['tours', 'Tour & Travels (Bus)', 'events', 'bus', 'Tour Operator', 'bus:Bus Booking|beach:Group Tours|om:Pilgrimage Tours|school:School & College Trips|hotel:Hotel & Stay Booking', 'food'],
  ['packers', 'Packers & Movers', 'events', 'moving', 'Packers & Movers', 'moving:House Shifting|box:Office Shifting|car-side:Car Transport', 'tech'],
  ['courier', 'Courier Service', 'events', 'box', 'Courier Services', 'box:Local Delivery|fast:Express Courier|flight:International Courier|box:Packing Service|briefcase:Business Shipping', 'food'],
  // real estate & stay
  ['property', 'Property Dealer', 'realestate', 'house', 'Property Consultant', 'house:Buy Property|key:Rent / Lease|building:Commercial Property|chart:Investment Advice|invoice:Legal & Loan Help'],
  ['builder', 'Builder & Developer', 'realestate', 'building', 'Builder & Developer', 'building:New Flats|house:Independent Houses|chart:Easy Payment Plans|shop:Commercial Shops|key:Ready-to-Move Homes', 'legal'],
  ['pg', 'PG / Hostel', 'realestate', 'bed', 'PG Accommodation', 'bed:Single & Sharing Rooms|bowl:Meals Included|wifi:Wi-Fi & Laundry|shield:Safety & Security|broom:Housekeeping', 'tech'],
  ['hotel', 'Hotel / Guest House', 'realestate', 'hotel', 'Hotel', 'bed:Deluxe Rooms|bowl:Restaurant|calendar:Banquet Hall|car-side:Airport & Station Pickup|briefcase:Meeting Rooms', 'jewel'],
  ['banquet', 'Banquet Hall / Lawn', 'realestate', 'calendar', 'Banquet Hall', 'calendar:Wedding Venue|cake:Party Hall|bowl:In-house Catering|palette:Decoration Packages|car-side:Parking & Valet', 'jewel'],
  // automobile
  ['car-service', 'Car Service & Repair', 'auto', 'car', 'Car Workshop', 'car:Car Service|tools:Denting & Painting|oil:Oil Change|ac:Car AC Repair|spray:Car Washing & Detailing'],
  ['bike-service', 'Bike Service', 'auto', 'bike', 'Bike Mechanic', 'bike:Bike Service|oil:Oil Change|tools:Engine Repair|tools:Brake & Clutch Repair|spray:Bike Washing'],
  ['car-wash', 'Car Wash & Detailing', 'auto', 'water', 'Car Care Studio', 'water:Car Wash|sparkle:Car Polish|shield:Ceramic Coating', 'tech'],
  ['driving-cab', 'Driver on Call', 'auto', 'car-side', 'Driver Services', 'car-side:Daily Driver|flight:Airport Driver|bus:Outstation Driver|calendar:Monthly Driver|user-doctor:Hospital Visit Driver', 'tech'],
  ['car-dealer', 'Car Dealer', 'auto', 'car-side', 'Car Dealer', 'car-side:Test Drive at Home|car:Old Car Exchange|bank:Car Loan & Insurance|invoice:RC & Registration Help|car:Certified Used Cars', 'legal'],
  ['bike-showroom', 'Bike Showroom', 'auto', 'bike', 'Two-Wheeler Showroom', 'bike:Test Ride|bank:Easy EMI & Finance|invoice:RTO Registration|tools:Free Servicing|shield:Accessories & Insurance', 'gym'],
  ['auto-parts', 'Auto Parts Shop', 'auto', 'gear', 'Auto Parts Dealer', 'gear:Parts Fitting|tools:Genuine Part Matching|fast:Same-Day Delivery|oil:Oil Change|oil:Lubricants & Batteries', 'tech'],
  ['tyres', 'Tyre Shop', 'auto', 'car', 'Tyre Dealer', 'tools:Wheel Alignment|gear:Wheel Balancing|car:Tyre Fitting & Puncture Repair|fast:Nitrogen Air Filling|bolt:Battery Check & Replacement', 'tech'],
  // food & restaurants
  ['restaurant', 'Restaurant', 'food', 'utensils', 'Restaurant', 'utensils:Dine-In|fast:Home Delivery|calendar:Table Booking|cake:Party & Event Booking|bowl:Catering Orders'],
  ['cafe', 'Cafe', 'food', 'tea', 'Cafe', 'tea:Dine-In|fast:Takeaway & Delivery|cake:Birthday Parties|laptop:Work-Friendly Space|cake:Custom Cakes & Desserts', 'legal'],
  ['bakery', 'Bakery & Cakes', 'food', 'cake', 'Bakery', 'cake:Custom Cake Orders|gift:Party & Event Orders|fast:Home Delivery|star:Theme Cakes Design|bread:Daily Fresh Bakes', 'salon'],
  ['sweets', 'Sweet Shop', 'food', 'sweets', 'Sweet Shop', 'gift:Festival Gift Packing|bowl:Wedding & Party Orders|fast:Home Delivery|calendar:Bulk Orders', 'jewel'],
  ['fastfood', 'Fast Food Corner', 'food', 'burger', 'Fast Food', 'fast:Home Delivery|bag:Takeaway|cake:Party Orders|utensils:Dine-In|star:Combo Meals'],
  ['tiffin', 'Tiffin Service', 'food', 'bowl', 'Home Tiffin Service', 'bowl:Daily Tiffin Delivery|calendar:Monthly Plans|briefcase:Office Lunch Supply|heart:Diet Meals on Request|calendar:Weekend Special Menu', 'green'],
  ['juice', 'Juice & Shake Corner', 'food', 'lemon', 'Juice Bar', 'lemon:Fresh Juice on Order|fast:Home Delivery|gift:Party Orders|heart:Diet & Detox Plans|apple:Fruit Bowls & Salads', 'green'],
  ['icecream', 'Ice Cream Parlour', 'food', 'icecream', 'Ice Cream Parlour', 'cake:Party Orders|gift:Wedding & Event Counters|fast:Home Delivery|calendar:Bulk Orders|cake:Ice Cream Cakes', 'salon'],
  ['dhaba', 'Dhaba', 'food', 'bowl', 'Family Dhaba', 'utensils:Family Dine-In|fast:Home Delivery|bus:Bus & Truck Stop|cake:Party Booking|bowl:Thali Meals'],
  ['pizza', 'Pizza Shop', 'food', 'pizza', 'Pizza Shop', 'fast:Home Delivery in 30 Min|bag:Takeaway|cake:Birthday Parties|utensils:Dine-In|star:Combo Offers', 'gym'],
  // shops & retail
  ['grocery', 'Grocery / Kirana Store', 'shop', 'basket', 'Grocery Store', 'fast:Free Home Delivery|mobile:Order on WhatsApp|calendar:Monthly Ration Plan|money:Credit for Regular Customers|basket:Bulk & Party Orders'],
  ['fruits', 'Fruits & Vegetables', 'shop', 'apple', 'Fresh Fruits & Vegetables', 'fast:Home Delivery|mobile:Order on WhatsApp|gift:Fruit Baskets & Gifting|calendar:Daily Supply for Hotels|apple:Cut Fruits & Salads'],
  ['dairy', 'Dairy / Milk Booth', 'shop', 'cow', 'Dairy Shop', 'fast:Daily Milk Delivery|calendar:Monthly Subscription|bowl:Paneer & Curd on Order|gift:Bulk Orders for Events', 'tech'],
  ['meat', 'Meat & Fish Shop', 'shop', 'chicken', 'Meat Shop', 'fast:Home Delivery|chicken:Cleaning & Cutting|calendar:Bulk Orders for Parties|shield:Hygienic Packing|fish:Marinated & Ready to Cook', 'blood'],
  ['clothing', 'Clothing Store', 'shop', 'shirt', 'Fashion Store', 'scissors:Alteration & Fitting|shirt:Personal Styling Help|fast:Home Delivery|gift:Gift Wrapping|tag:Festival & Wedding Collection', 'salon'],
  ['saree', 'Saree & Ethnic Wear', 'shop', 'dress', 'Saree Showroom', 'scissors:Fall, Pico & Blouse Stitching|dress:Bridal Shopping Help|tools:Saree Draping|fast:Home Delivery|gift:Gift Packing', 'jewel'],
  ['kidswear', 'Kids Wear', 'shop', 'baby', 'Kids Fashion', 'scissors:Alteration & Fitting|gift:Gift Packing|fast:Home Delivery|star:Party Wear Styling|child:School Uniforms', 'salon'],
  ['footwear', 'Footwear Shop', 'shop', 'shoe', 'Footwear Store', 'shoe:Foot Size Checking|tools:Shoe Repair|fast:Home Delivery|money:Easy Exchange|run:Sports Shoe Advice', 'food'],
  ['jewellery', 'Jewellery Shop', 'shop', 'gem', 'Jeweller', 'gem:Custom Jewellery Design|tools:Jewellery Repair & Polishing|scale-gold:Gold Purity & Hallmark Testing|coins:Old Gold Exchange|ring:Ring Resizing|crown:Bridal Jewellery Consultation', 'jewel'],
  ['artificial', 'Artificial Jewellery', 'shop', 'gem', 'Fashion Jewellery', 'gem:Bridal Set on Rent|star:Jewellery Matching with Outfit|tools:Repair & Polishing|gift:Gift Packing|gem:Custom Jewellery Orders', 'salon'],
  ['watch', 'Watch Shop', 'shop', 'clock', 'Watch Store', 'tools:Watch Repair|bolt:Battery Replacement|clock:Strap & Glass Change|shield:Warranty Service|gift:Gift Packing', 'legal'],
  ['mobile-shop', 'Mobile Shop', 'shop', 'mobile', 'Mobile Store', 'tools:Mobile Repair|mobile:Screen & Battery Change|shield:Screen Guard Fitting|money:Old Phone Exchange', 'tech'],
  ['electronics', 'Electronics Showroom', 'shop', 'tv', 'Electronics Store', 'tools:Installation at Home|gear:Repair & Service|bank:Easy EMI|money:Old Product Exchange|shield:Extended Warranty', 'tech'],
  ['computer-shop', 'Computer Shop', 'shop', 'computer', 'Computer Store', 'tools:Laptop & PC Repair|computer:Software & Windows Install|gear:Upgrade (RAM / SSD)|briefcase:AMC for Offices|print:Printer & CCTV Setup', 'tech'],
  ['furniture', 'Furniture Shop', 'shop', 'sofa', 'Furniture Showroom', 'ruler:Custom Furniture Making|tools:Furniture Repair & Polish|fast:Free Home Delivery|hammer:Fitting at Home|chair:Office Furniture', 'food'],
  ['mattress', 'Mattress & Bedding', 'shop', 'bed', 'Mattress Store', 'bed:Right Mattress Advice|fast:Free Home Delivery|ruler:Custom Size Mattress|money:Old Mattress Exchange|bed:Pillows & Bed Sheets', 'tech'],
  ['hardware', 'Hardware Shop', 'shop', 'tools', 'Hardware Store', 'tools:Tool Repair|ruler:Cutting to Size|fast:Site Delivery|user-tie:Plumber & Fitter Contacts|tap:Pipes & Sanitary Fittings', 'food'],
  ['electrical', 'Electrical Shop', 'shop', 'plug', 'Electrical Store', 'plug:Wiring Work|fan:Fan & Light Fitting|tools:Appliance Repair|bolt:Inverter Installation|solar:Solar & Inverter Advice', 'tech'],
  ['paint-shop', 'Paint Shop', 'shop', 'roller', 'Paint Store', 'palette:Colour Mixing & Matching|house:Colour Advice|roller:Painter Booking|fast:Site Delivery|droplet:Waterproofing Products', 'salon'],
  ['sanitary', 'Sanitary & Tiles', 'shop', 'shower', 'Sanitary & Tiles Store', 'shower:Bathroom Design Advice|tap:Fitting & Plumbing|bricks:Tile Laying|fast:Site Delivery|tools:Bathroom Renovation', 'tech'],
  ['building-material', 'Building Material', 'shop', 'bricks', 'Building Material Supplier', 'fast:Site Delivery|calc:Material Estimate|money:Bulk Rates for Builders|truck:Same-Day Truck Supply', 'food'],
  ['stationery', 'Stationery Shop', 'shop', 'pen', 'Stationery Store', 'print:Photocopy & Printing|book:Spiral Binding|pen:Lamination|school:School Bulk Orders|gift:Office Supplies', 'edu'],
  ['books', 'Book Store', 'shop', 'book-open', 'Book Store', 'book:Book Ordering on Request|school:School Book Sets|fast:Home Delivery|money:Old Book Exchange|graduation:Competitive Exam Books', 'edu'],
  ['gifts', 'Gift Shop', 'shop', 'gift', 'Gift Store', 'gift:Gift Wrapping|heart:Personalised Gift Making|briefcase:Corporate Gifting|fast:Home Delivery|heart:Gift Hampers', 'salon'],
  ['toys', 'Toy Shop', 'shop', 'game', 'Toy Store', 'gift:Gift Wrapping|cake:Birthday Return Gifts|tools:Toy Repair|fast:Home Delivery|school:Educational Toys', 'edu'],
  ['cosmetics', 'Cosmetics Shop', 'shop', 'sparkle', 'Cosmetics Store', 'sparkle:Skin Type Advice|paintbrush:Makeup Trial|gift:Gift Packing|fast:Home Delivery', 'salon'],
  ['sports-shop', 'Sports Shop', 'shop', 'football', 'Sports Store', 'football:Bat Knocking & Grip Change|tools:Racket Stringing|school:School & Club Orders|fast:Home Delivery', 'gym'],
  ['cycle-shop', 'Bicycle Shop', 'shop', 'cycle', 'Cycle Store', 'tools:Cycle Repair|gear:Servicing & Tuning|cycle:Cycle Fitting|money:Old Cycle Exchange', 'tech'],
  ['pet-shop', 'Pet Shop', 'shop', 'paw', 'Pet Store', 'scissors:Pet Grooming|paw:Pet Care Advice|fast:Home Delivery|calendar:Pet Boarding'],
  ['nursery', 'Plant Nursery', 'shop', 'seedling', 'Plant Nursery', 'tree:Garden Design & Setup|seedling:Plant Care Visits|leaf:Potting & Re-potting|fast:Home Delivery'],
  ['kitchenware', 'Kitchen & Utensils', 'shop', 'kitchen', 'Kitchenware Store', 'tools:Mixer & Cooker Repair|gift:Gift Packing|fast:Home Delivery|money:Old Utensil Exchange', 'food'],
  ['home-decor', 'Home Decor', 'shop', 'chimney', 'Home Decor Store', 'chimney:Interior Decor Advice|ruler:Curtain Stitching & Fitting|hammer:Wall Decor Fitting|fast:Home Delivery', 'legal'],
  ['bags', 'Bags & Luggage', 'shop', 'bag', 'Bags Store', 'tools:Bag & Zip Repair|pen:Name Printing|school:School Bulk Orders|fast:Home Delivery', 'tech'],
  ['handicrafts', 'Handicrafts', 'shop', 'palette', 'Handicraft Store', 'palette:Custom Handmade Orders|briefcase:Corporate Gifting|gift:Gift Packing|fast:Delivery Across India', 'food'],
  ['organic', 'Organic Store', 'shop', 'leaf', 'Organic Store', 'fast:Home Delivery|calendar:Monthly Subscription|heart:Healthy Diet Advice|mobile:Order on WhatsApp'],
  ['dryfruits', 'Dry Fruits & Spices', 'shop', 'chilli', 'Dry Fruits Store', 'gift:Gift Box Packing|briefcase:Corporate & Wedding Orders|fast:Home Delivery|calendar:Bulk Orders', 'food'],
  ['water-supply', 'Water Supplier', 'shop', 'bottle', 'Water Supplier', 'fast:Daily Water Jar Delivery|calendar:Monthly Plans|briefcase:Office & Event Supply|droplet:Water Quality Testing', 'tech'],
  ['gas', 'Gas Agency', 'shop', 'fuel', 'Gas Agency', 'fuel:New Connection|fast:Cylinder Home Delivery|tools:Stove Repair|shield:Safety Check', 'blood'],
  ['wholesale', 'Wholesaler / Distributor', 'shop', 'boxes', 'Wholesale Distributor', 'boxes:Bulk Supply|fast:Fast Delivery|money:Credit for Retailers|warehouse:Stock Booking', 'tech'],
  // agriculture & industry
  ['seeds', 'Seeds & Fertilizers', 'agri', 'seedling', 'Agri Store', 'seedling:Crop Advice|droplet:Soil Testing|spray:Spraying Service|fast:Farm Delivery'],
  ['tractor', 'Tractor & Farm Equipment', 'agri', 'tractor', 'Tractor Dealer', 'tools:Tractor Repair & Service|bank:Easy Finance|tractor:Tractor on Rent|invoice:RTO Registration', 'food'],
  ['manufacturer', 'Manufacturer / Factory', 'agri', 'factory', 'Manufacturer', 'factory:Custom Manufacturing|boxes:Bulk Orders|cube:Sample Making|fast:Pan-India Supply', 'tech'],
  ['scrap', 'Scrap Dealer', 'agri', 'recycle', 'Scrap Dealer', 'truck:Free Pickup from Home|scale-gold:Correct Weighing|recycle:Safe Recycling|money:Instant Payment', 'green'],
]

export const BUSINESSES = LIST.map(([key, label, group, icon, title, items, theme, kind]) => ({
  key, label, group, icon, title, theme: theme || GROUPS[group].theme, kind: kind || GROUPS[group].kind,
  items: items.split('|').map(s => { const [i, t] = s.split(':'); return { icon: i, title: t } }),
}))
export const businessOf = key => BUSINESSES.find(b => b.key === key)

// card fields a business type fills in (everything stays editable)
// a colour of its own for every business type (several shades per group), so cards and printed cards are not all alike
const PALETTE = {
  health: ['#0d4fa3', '#0f766e', '#0e7490', '#1d4ed8', '#047857', '#0369a1'], beauty: ['#db2777', '#be185d', '#c026d3', '#e11d48', '#9d174d'],
  fitness: ['#e11d48', '#ea580c', '#dc2626', '#b91c1c'], education: ['#6d28d9', '#4338ca', '#7c3aed', '#0369a1', '#4f46e5'],
  professional: ['#1e3a8a', '#334155', '#7c2d12', '#0f766e', '#4338ca'], home: ['#0b3a8f', '#0369a1', '#b45309', '#15803d', '#c2410c', '#0f766e'],
  events: ['#db2777', '#9333ea', '#ea580c', '#0f766e', '#be185d'], realestate: ['#12814d', '#0f766e', '#1e40af', '#854d0e'],
  auto: ['#dc2626', '#1f2937', '#b91c1c', '#0369a1'], food: ['#ea580c', '#b45309', '#dc2626', '#a16207', '#c2410c'],
  shop: ['#12814d', '#0891b2', '#7c3aed', '#be123c', '#a16207', '#0d9488'], agri: ['#4d7c0f', '#15803d', '#854d0e', '#3f6212'],
}
export const colourOf = key => {
  const b = businessOf(key)
  if (!b || THEMES[b.theme]?.mode === 'dark') return b ? THEMES[b.theme].primary : '' // dark designs keep their gold / red accent
  if (b.theme !== GROUPS[b.group].theme) return THEMES[b.theme].primary // a business with its own design (e.g. Pathology Lab = red) keeps that colour
  const list = PALETTE[b.group] || [THEMES[b.theme].primary]
  return list[BUSINESSES.filter(x => x.group === b.group).indexOf(b) % list.length]
}

export function cardForBusiness(key) {
  const b = businessOf(key)
  if (!b) return {}
  const g = GROUPS[b.group]
  const products = b.kind === 'products'
  return {
    businessType: key, offerType: 'services', theme: b.theme, primary: colourOf(key), brandIcon: b.icon, title: b.title, tagline: g.tagline,
    ctaLabel: products ? 'Order Now' : g.cta, ctaType: 'contact',
    actions: products ? ['call', 'whatsapp', 'location', 'share'] : ['call', 'whatsapp', 'booking', 'location'],
    services: b.items.map(i => ({ ...i, desc: '', points: [], helps: [] })),
  }
}

// a starting "About" text for a new card
export function aboutFor(key, business, city) {
  const b = businessOf(key)
  if (!b) return ''
  return `${business || 'We'} ${business ? 'is' : 'are'} a trusted ${b.label.split(' / ')[0].toLowerCase()} in ${city || 'your city'}. ${GROUPS[b.group].about}`
}
