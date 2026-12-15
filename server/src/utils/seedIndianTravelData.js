require('dotenv').config();
const mongoose = require('mongoose');
const Destination = require('../models/Destination');
const Hotel = require('../models/Hotel');
const Transportation = require('../models/Transportation');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/travel-booking';

const INDIAN_DESTINATIONS = [
  {
    name: 'Pune, India',
    country: 'India',
    description: 'Cultural capital of Maharashtra known for historic forts, lush Sahyadri hills, cafes, and vibrant heritage.',
    images: ['https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 450,
    attractions: ['Shaniwar Wada', 'Aga Khan Palace', 'Sinhagad Fort'],
    activities: ['Heritage Walk', 'Fort Trekking', 'Local Street Food Tour'],
  },
  {
    name: 'Mumbai, India',
    country: 'India',
    description: 'India’s bustling financial and coastal metropolis blending colonial landmarks, Marine Drive sunsets, and culinary diversity.',
    images: ['https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 700,
    attractions: ['Gateway of India', 'Marine Drive', 'Elephanta Caves'],
    activities: ['Ferry Ride', 'Bollywood Studio Tour', 'Coastal Promenade'],
  },
  {
    name: 'Goa, India',
    country: 'India',
    description: 'Sun-drenched coastal paradise famed for golden beaches, Portuguese architecture, seafood shacks, and laid-back nightlife.',
    images: ['https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 600,
    attractions: ['Baga Beach', 'Basilica of Bom Jesus', 'Dudhsagar Falls'],
    activities: ['Water Sports', 'Sunset Cruise', 'Old Goa Heritage Trail'],
  },
  {
    name: 'Manali, India',
    country: 'India',
    description: 'Picturesque Himalayan valley town surrounded by snow-dusted peaks, pine forests, and adventure trails.',
    images: ['https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 520,
    attractions: ['Solang Valley', 'Rohtang Pass', 'Hadimba Devi Temple'],
    activities: ['Paragliding', 'River Rafting', 'Mountain Cafe Hopping'],
  },
  {
    name: 'Jaipur, India',
    country: 'India',
    description: 'The Pink City of Rajasthan showcasing majestic hilltop forts, royal palaces, and bustling traditional bazaars.',
    images: ['https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 550,
    attractions: ['Amber Fort', 'Hawa Mahal', 'City Palace'],
    activities: ['Palace Guided Tour', 'Bazaar Shopping', 'Rajasthani Folk Dinner'],
  },
  {
    name: 'Delhi, India',
    country: 'India',
    description: 'Historic capital seamlessly uniting Mughal monuments, tree-lined boulevards, museums, and iconic street food.',
    images: ['https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 580,
    attractions: ['India Gate', 'Qutub Minar', 'Humayun Tomb'],
    activities: ['Old Delhi Rickshaw Ride', 'Monument Hopping', 'Chandni Chowk Food Walk'],
  },
  {
    name: 'Kerala, India',
    country: 'India',
    description: 'God’s Own Country celebrated for serene emerald backwaters, tea-covered hills, Ayurveda retreats, and spice plantations.',
    images: ['https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 620,
    attractions: ['Alleppey Backwaters', 'Munnar Tea Gardens', 'Fort Kochi'],
    activities: ['Houseboat Cruise', 'Kathakali Performance', 'Spice Garden Tour'],
  },
  {
    name: 'Lonavala, India',
    country: 'India',
    description: 'Misty Western Ghats hill station popular for monsoon waterfalls, scenic viewpoints, caves, and weekend getaways.',
    images: ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 350,
    attractions: ['Tiger Point', 'Bhushi Dam', 'Karla Caves'],
    activities: ['Valley Viewpoint Drive', 'Waterfall Trek', 'Chikki Tasting'],
  },
  {
    name: 'Shimla, India',
    country: 'India',
    description: 'Classic Himalayan hill station featuring colonial architecture, cedar ridges, Ridge promenades, and toy-train vistas.',
    images: ['https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 500,
    attractions: ['The Ridge', 'Mall Road', 'Jakhoo Temple'],
    activities: ['Heritage Ridge Walk', 'Kufri Excursion', 'Toy Train Ride'],
  },
  {
    name: 'Udaipur, India',
    country: 'India',
    description: 'The City of Lakes enchants visitors with shimmering marble palaces, lakeside ghats, and sunset boat rides.',
    images: ['https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80'],
    estimatedCost: 650,
    attractions: ['City Palace Udaipur', 'Lake Pichola', 'Jag Mandir'],
    activities: ['Sunset Lake Boat Ride', 'Palace Museum Visit', 'Rooftop Dining'],
  },
];

const INDIAN_HOTELS = [
  {
    name: 'The Westin Pune Koregaon Park',
    destinationKey: 'Pune, India',
    description: 'Contemporary five-star riverside sanctuary in Koregaon Park with Heavenly Beds, tranquil spa suites, and rooftop dining.',
    address: '36/3-B Koregaon Park Annexe, Mundhwa Road, Pune, Maharashtra 411001',
    location: 'Koregaon Park, Pune',
    pricePerNight: 145,
    starRating: 5,
    availableRooms: 18,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Spa', 'Fitness Center', 'Restaurant', 'Valet Parking'],
    images: ['https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 20 6721 0000', email: 'reservations.pune@westin-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Lemon Tree Hotel Pune',
    destinationKey: 'Pune, India',
    description: 'Smart upscale business and leisure hotel near Pune Station offering bright rooms, cafe dining, and quick airport access.',
    address: '15 & 15A Connaught Road, Modi Colony, Pune, Maharashtra 411001',
    location: 'Connaught Road, Pune',
    pricePerNight: 78,
    starRating: 4,
    availableRooms: 24,
    facilities: ['Free Wi-Fi', 'Breakfast Included', 'AC Rooms', 'Parking', 'Business Lounge'],
    images: ['https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 20 4423 2323', email: 'desk.pune@lemontree-demo.in' },
    isAvailable: true,
  },
  {
    name: 'The Taj Mahal Palace Mumbai',
    destinationKey: 'Mumbai, India',
    description: 'Iconic sea-facing heritage landmark overlooking the Gateway of India with timeless suites, Jiva Spa, and celebrated restaurants.',
    address: 'Apollo Bunder, Colaba, Mumbai, Maharashtra 400001',
    location: 'Colaba, Mumbai',
    pricePerNight: 295,
    starRating: 5,
    availableRooms: 12,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Ocean View', 'Fine Dining', 'Spa', 'Airport Shuttle'],
    images: ['https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 22 6665 3366', email: 'concierge.mumbai@taj-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Trident Hotel Nariman Point',
    destinationKey: 'Mumbai, India',
    description: 'Refined coastal tower along Marine Drive offering panoramic Arabian Sea views, executive lounges, and attentive service.',
    address: 'CR 2, Nariman Point, Marine Drive, Mumbai, Maharashtra 400021',
    location: 'Nariman Point, Mumbai',
    pricePerNight: 210,
    starRating: 5,
    availableRooms: 16,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Sea View', 'Restaurant', 'Fitness Center', 'Parking'],
    images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 22 6632 4343', email: 'stay.nariman@trident-demo.in' },
    isAvailable: true,
  },
  {
    name: 'ITC Maratha Mumbai',
    destinationKey: 'Mumbai, India',
    description: 'Grand luxury property inspired by Maratha architecture situated minutes from Mumbai International Airport.',
    address: 'Sahar Road, Andheri East, Mumbai, Maharashtra 400099',
    location: 'Andheri East, Mumbai',
    pricePerNight: 175,
    starRating: 5,
    availableRooms: 20,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Airport Shuttle', 'Spa', 'Restaurant', 'Parking'],
    images: ['https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 22 2830 3030', email: 'maratha.desk@itc-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Taj Exotica Resort & Spa Goa',
    destinationKey: 'Goa, India',
    description: 'Mediterranean-style beachfront estate stretched across 56 acres of tropical gardens along Benaulim Beach in South Goa.',
    address: 'Calwaddo, Benaulim, Salcete, South Goa 403716',
    location: 'Benaulim, South Goa',
    pricePerNight: 240,
    starRating: 5,
    availableRooms: 14,
    facilities: ['Free Wi-Fi', 'Beachfront', 'Swimming Pool', 'Spa', 'Water Sports', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 832 668 3333', email: 'exotica.goa@taj-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Alila Diwa Goa',
    destinationKey: 'Goa, India',
    description: 'Boutique contemporary Goan resort overlooking lush paddy fields near Majorda Beach with an infinity pool and courtyard bar.',
    address: '48/10 Adao Waddo, Majorda, Salcete, Goa 403713',
    location: 'Majorda, Goa',
    pricePerNight: 165,
    starRating: 5,
    availableRooms: 15,
    facilities: ['Free Wi-Fi', 'Infinity Pool', 'Spa', 'Airport Pickup', 'AC Rooms', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 832 274 6800', email: 'diwa.goa@alila-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Lemon Tree Amarante Beach Resort Goa',
    destinationKey: 'Goa, India',
    description: 'Vibrant Portuguese-inspired resort steps from Candolim Beach featuring courtyard pools and breezy coastal rooms.',
    address: 'Vaddy, Candolim, Bardez, North Goa 403515',
    location: 'Candolim, North Goa',
    pricePerNight: 95,
    starRating: 4,
    availableRooms: 22,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Near Beach', 'Breakfast Included', 'AC Rooms', 'Parking'],
    images: ['https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 832 398 8188', email: 'amarante.goa@lemontree-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Span Resort & Spa Manali',
    destinationKey: 'Manali, India',
    description: 'Riverside luxury mountain retreat perched along the Beas River with cozy cottages, orchards, and snow-peak vistas.',
    address: '14 Mile, Kullu-Manali Highway, Katrain, Himachal Pradesh 175129',
    location: 'Beas Riverfront, Manali',
    pricePerNight: 150,
    starRating: 5,
    availableRooms: 11,
    facilities: ['Free Wi-Fi', 'Mountain View', 'Spa', 'Riverfront', 'Heated Rooms', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1518733057094-95b53143d2a7?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 1902 240 138', email: 'stay@spanmanali-demo.in' },
    isAvailable: true,
  },
  {
    name: 'The Himalayan Manali',
    destinationKey: 'Manali, India',
    description: 'Victorian Gothic castle hotel and stone cottages framed by apple orchards and dramatic Himalayan ridges.',
    address: 'Hadimba Road, Near Hadimba Temple, Manali, Himachal Pradesh 175131',
    location: 'Hadimba Road, Manali',
    pricePerNight: 115,
    starRating: 4,
    availableRooms: 14,
    facilities: ['Free Wi-Fi', 'Heated Pool', 'Mountain View', 'Fireplace Lounge', 'Parking', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1501117716987-c8e1ecb210ff?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 1902 250 999', email: 'bookings@himalayanmanali-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Rambagh Palace Jaipur',
    destinationKey: 'Jaipur, India',
    description: 'Former residence of the Maharaja of Jaipur set amidst manicured Mughal gardens with royal suites and courtyard dining.',
    address: 'Bhawani Singh Road, Rambagh, Jaipur, Rajasthan 302005',
    location: 'Bhawani Singh Road, Jaipur',
    pricePerNight: 320,
    starRating: 5,
    availableRooms: 9,
    facilities: ['Free Wi-Fi', 'Heritage Palace', 'Swimming Pool', 'Spa', 'Fine Dining', 'Valet Parking'],
    images: ['https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 141 238 5700', email: 'palace.jaipur@rambagh-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Holiday Inn Jaipur City Centre',
    destinationKey: 'Jaipur, India',
    description: 'Modern family-friendly hotel in central Jaipur with a rooftop pool, fitness lounge, and easy access to Hawa Mahal.',
    address: 'Commercial Plot 1, Sardar Patel Marg, Bais Godam, Jaipur 302001',
    location: 'Bais Godam, Jaipur',
    pricePerNight: 88,
    starRating: 4,
    availableRooms: 26,
    facilities: ['Free Wi-Fi', 'Rooftop Pool', 'AC Rooms', 'Restaurant', 'Parking', 'Gym'],
    images: ['https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 141 422 2444', email: 'citycentre@holidayjaipur-demo.in' },
    isAvailable: true,
  },
  {
    name: 'The Leela Palace New Delhi',
    destinationKey: 'Delhi, India',
    description: 'Opulent Lutyens-inspired luxury hotel in Chanakyapuri featuring temperature-controlled rooftop pool and butler service.',
    address: 'Africa Avenue, Chanakyapuri, Diplomatic Enclave, New Delhi 110023',
    location: 'Chanakyapuri, New Delhi',
    pricePerNight: 265,
    starRating: 5,
    availableRooms: 13,
    facilities: ['Free Wi-Fi', 'Rooftop Pool', 'Spa', 'Fine Dining', 'Airport Chauffeur', 'Concierge'],
    images: ['https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 11 3933 1234', email: 'delhi.palace@leela-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Radisson Blu Plaza Delhi Airport',
    destinationKey: 'Delhi, India',
    description: 'Well-connected transit and leisure hotel off NH-8 near Indira Gandhi International Airport with outdoor pool and spa.',
    address: 'NH-8, Near IGI Airport, Mahipalpur, New Delhi 110037',
    location: 'Mahipalpur, New Delhi',
    pricePerNight: 112,
    starRating: 4,
    availableRooms: 28,
    facilities: ['Free Wi-Fi', 'Swimming Pool', 'Airport Shuttle', '24h Dining', 'AC Rooms', 'Parking'],
    images: ['https://images.unsplash.com/photo-1568495248636-6432b97bd949?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 11 2677 9191', email: 'airport@radissondelhi-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Kumarakom Lake Resort Kerala',
    destinationKey: 'Kerala, India',
    description: 'Award-winning backwater heritage resort beside Vembanad Lake offering meandering pool villas and Ayurvedic wellness.',
    address: 'Kumarakom North Post, Kottayam, Kerala 686563',
    location: 'Vembanad Lake, Kumarakom, Kerala',
    pricePerNight: 230,
    starRating: 5,
    availableRooms: 10,
    facilities: ['Free Wi-Fi', 'Lakefront Villas', 'Ayurveda Spa', 'Infinity Pool', 'Houseboat Rides', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 481 252 4900', email: 'reservations@kumarakomresort-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Coconut Lagoon Kumarakom',
    destinationKey: 'Kerala, India',
    description: 'Eco-heritage backwater retreat accessible by boat featuring restored wooden tharavadu cottages and traditional Kerala cuisine.',
    address: 'Kavanattinkara, Kumarakom, Kottayam, Kerala 686563',
    location: 'Kumarakom, Kerala',
    pricePerNight: 155,
    starRating: 4,
    availableRooms: 16,
    facilities: ['Free Wi-Fi', 'Backwater Cruises', 'Ayurveda Center', 'Swimming Pool', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1573052905904-34ad8c27f0cc?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 481 252 4491', email: 'lagoon@cghearth-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Fariyas Resort Lonavala',
    destinationKey: 'Lonavala, India',
    description: 'Hilltop five-star leisure resort overlooking the Frichley Hills with an indoor heated pool, water park, and family suites.',
    address: 'Frichley Hill Road, Tungarli, Lonavala, Maharashtra 410401',
    location: 'Tungarli Hills, Lonavala',
    pricePerNight: 120,
    starRating: 5,
    availableRooms: 19,
    facilities: ['Free Wi-Fi', 'Water Park', 'Indoor Pool', 'Kids Club', 'Parking', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 2114 668 200', email: 'lonavala@fariyas-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Zostel Plus Lonavala Villa Stay',
    destinationKey: 'Lonavala, India',
    description: 'Boutique three-star hillside boutique stay nestled amidst misty Sahyadri meadows with valley balconies and bonfire deck.',
    address: 'Plot 14, Khandala Ghat View Road, Lonavala, Maharashtra 410401',
    location: 'Khandala Ghat, Lonavala',
    pricePerNight: 64,
    starRating: 3,
    availableRooms: 17,
    facilities: ['Free Wi-Fi', 'Valley View', 'Cafe', 'Parking', 'Garden Lounge'],
    images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 2114 270 550', email: 'stay.lonavala@hillstay-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Wildflower Hall Shimla in the Himalayas',
    destinationKey: 'Shimla, India',
    description: 'Luxury mountain sanctuary set 8,250 feet amidst dense cedar forests offering heated outdoor whirlpool and panoramic decks.',
    address: 'Chharabra, Shimla, Himachal Pradesh 171012',
    location: 'Chharabra, Shimla',
    pricePerNight: 275,
    starRating: 5,
    availableRooms: 8,
    facilities: ['Free Wi-Fi', 'Heated Whirlpool', 'Mountain Spa', 'Pine Forest Trails', 'Fine Dining', 'Parking'],
    images: ['https://images.unsplash.com/photo-1549294413-26f195200c16?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 177 264 8585', email: 'wildflower@oberoishimla-demo.in' },
    isAvailable: true,
  },
  {
    name: 'The Oberoi Cecil Shimla',
    destinationKey: 'Shimla, India',
    description: 'Restored heritage hill station hotel along Chaura Maidan featuring atrium lounges, indoor heated pool, and colonial charm.',
    address: 'Chaura Maidan Road, Nabha, Shimla, Himachal Pradesh 171004',
    location: 'Chaura Maidan, Shimla',
    pricePerNight: 195,
    starRating: 5,
    availableRooms: 12,
    facilities: ['Free Wi-Fi', 'Indoor Heated Pool', 'Spa', 'Heritage Lounge', 'Parking', 'Restaurant'],
    images: ['https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 177 280 4848', email: 'cecil@oberoishimla-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Taj Lake Palace Udaipur',
    destinationKey: 'Udaipur, India',
    description: 'Floating 18th-century white marble palace set in the middle of Lake Pichola with private jetty boats and royal hospitality.',
    address: 'Pichola, Udaipur, Rajasthan 313001',
    location: 'Lake Pichola, Udaipur',
    pricePerNight: 360,
    starRating: 5,
    availableRooms: 7,
    facilities: ['Free Wi-Fi', 'Boat Transfer', 'Lake View', 'Spa', 'Royal Suites', 'Fine Dining'],
    images: ['https://images.unsplash.com/photo-1585506942812-e72b29cef752?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 294 242 8800', email: 'lakepalace@tajudaipur-demo.in' },
    isAvailable: true,
  },
  {
    name: 'Fateh Prakash Palace Udaipur',
    destinationKey: 'Udaipur, India',
    description: 'Regal lakeside palace inside the City Palace complex displaying royal artifacts, sunset terraces, and lakeside suites.',
    address: 'The City Palace Complex, Lake Pichola, Udaipur, Rajasthan 313001',
    location: 'City Palace Complex, Udaipur',
    pricePerNight: 185,
    starRating: 4,
    availableRooms: 15,
    facilities: ['Free Wi-Fi', 'Lake View', 'Heritage Decor', 'Restaurant', 'Swimming Pool', 'Parking'],
    images: ['https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=800&q=80'],
    contactDetails: { phone: '+91 294 252 8016', email: 'fateh@hrhudaipur-demo.in' },
    isAvailable: true,
  },
];

// Hours ahead & durationMinutes keep departure/arrival cleanly in the future whenever seeded
const TRANSPORT_OPTIONS = [
  // Flights (6)
  {
    type: 'flight',
    carrierName: 'IndiGo Airlines',
    origin: 'Mumbai',
    destination: 'Delhi',
    destinationKey: 'Delhi, India',
    hoursAhead: 48,
    durationMinutes: 130,
    duration: '2h 10m',
    pricePerPerson: 75,
    availableSeats: 42,
    vehicleClass: 'Airbus A320neo • Economy Flex',
    image: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'flight',
    carrierName: 'Air India',
    origin: 'Delhi',
    destination: 'Mumbai',
    destinationKey: 'Mumbai, India',
    hoursAhead: 52,
    durationMinutes: 135,
    duration: '2h 15m',
    pricePerPerson: 82,
    availableSeats: 36,
    vehicleClass: 'Boeing 787 Dreamliner • Economy',
    image: 'https://images.unsplash.com/photo-1556388158-158ea5ccacbd?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'flight',
    carrierName: 'SpiceJet',
    origin: 'Mumbai',
    destination: 'Goa',
    destinationKey: 'Goa, India',
    hoursAhead: 72,
    durationMinutes: 75,
    duration: '1h 15m',
    pricePerPerson: 58,
    availableSeats: 28,
    vehicleClass: 'Boeing 737 MAX • SpiceMax',
    image: 'https://images.unsplash.com/photo-1464037866557-684c92fe7b85?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'flight',
    carrierName: 'IndiGo Airlines',
    origin: 'Delhi',
    destination: 'Goa',
    destinationKey: 'Goa, India',
    hoursAhead: 76,
    durationMinutes: 155,
    duration: '2h 35m',
    pricePerPerson: 89,
    availableSeats: 31,
    vehicleClass: 'Airbus A321neo • Economy',
    image: 'https://images.unsplash.com/photo-1506012787146-f92b2d7d6d96?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'flight',
    carrierName: 'Vistara',
    origin: 'Mumbai',
    destination: 'Kerala',
    destinationKey: 'Kerala, India',
    hoursAhead: 96,
    durationMinutes: 120,
    duration: '2h 00m',
    pricePerPerson: 96,
    availableSeats: 24,
    vehicleClass: 'Airbus A320 • Premium Economy',
    image: 'https://images.unsplash.com/photo-1542296332-2e4473faf563?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'flight',
    carrierName: 'Akasa Air',
    origin: 'Pune',
    destination: 'Jaipur',
    destinationKey: 'Jaipur, India',
    hoursAhead: 100,
    durationMinutes: 105,
    duration: '1h 45m',
    pricePerPerson: 68,
    availableSeats: 44,
    vehicleClass: 'Boeing 737 MAX 8 • Economy',
    image: 'https://images.unsplash.com/photo-1529074963764-98f45c47344b?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },

  // Trains (6)
  {
    type: 'train',
    carrierName: 'Deccan Queen Express',
    origin: 'Mumbai',
    destination: 'Pune',
    destinationKey: 'Pune, India',
    hoursAhead: 30,
    durationMinutes: 195,
    duration: '3h 15m',
    pricePerPerson: 16,
    availableSeats: 64,
    vehicleClass: 'AC Chair Car (CC)',
    image: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'train',
    carrierName: 'Rajdhani Express',
    origin: 'Mumbai',
    destination: 'Delhi',
    destinationKey: 'Delhi, India',
    hoursAhead: 40,
    durationMinutes: 945,
    duration: '15h 45m',
    pricePerPerson: 52,
    availableSeats: 48,
    vehicleClass: 'AC 2-Tier Sleeper (2A)',
    image: 'https://images.unsplash.com/photo-1515165562839-978bbcf18277?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'train',
    carrierName: 'Shatabdi Express',
    origin: 'Delhi',
    destination: 'Jaipur',
    destinationKey: 'Jaipur, India',
    hoursAhead: 45,
    durationMinutes: 270,
    duration: '4h 30m',
    pricePerPerson: 24,
    availableSeats: 55,
    vehicleClass: 'Executive Chair Car (EC)',
    image: 'https://images.unsplash.com/photo-1532105956626-9569c03602f6?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'train',
    carrierName: 'Kerala Express',
    origin: 'Delhi',
    destination: 'Kerala',
    destinationKey: 'Kerala, India',
    hoursAhead: 65,
    durationMinutes: 2520,
    duration: '42h 00m',
    pricePerPerson: 65,
    availableSeats: 38,
    vehicleClass: 'AC 3-Tier Sleeper (3A)',
    image: 'https://images.unsplash.com/photo-1527295110-5145f6b148d0?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'train',
    carrierName: 'Shimla Kalka Rail',
    origin: 'Delhi',
    destination: 'Shimla',
    destinationKey: 'Shimla, India',
    hoursAhead: 58,
    durationMinutes: 540,
    duration: '9h 00m',
    pricePerPerson: 34,
    availableSeats: 30,
    vehicleClass: 'Vistadome Heritage Coach',
    image: 'https://images.unsplash.com/photo-1565551984260-65a6168e61e0?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'train',
    carrierName: 'Mewar Superfast Express',
    origin: 'Jaipur',
    destination: 'Udaipur',
    destinationKey: 'Udaipur, India',
    hoursAhead: 62,
    durationMinutes: 390,
    duration: '6h 30m',
    pricePerPerson: 22,
    availableSeats: 52,
    vehicleClass: 'AC 3-Tier Economy (3E)',
    image: 'https://images.unsplash.com/photo-1519817914152-22d216bb9170?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },

  // Buses (6)
  {
    type: 'bus',
    carrierName: 'VRL Travels',
    origin: 'Pune',
    destination: 'Goa',
    destinationKey: 'Goa, India',
    hoursAhead: 36,
    durationMinutes: 570,
    duration: '9h 30m',
    pricePerPerson: 22,
    availableSeats: 26,
    vehicleClass: 'Volvo 9600 Multi-Axle AC Sleeper',
    image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'bus',
    carrierName: 'MSRTC Shivneri',
    origin: 'Mumbai',
    destination: 'Lonavala',
    destinationKey: 'Lonavala, India',
    hoursAhead: 26,
    durationMinutes: 135,
    duration: '2h 15m',
    pricePerPerson: 9,
    availableSeats: 34,
    vehicleClass: 'Volvo B11R AC Seater',
    image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'bus',
    carrierName: 'Neeta Travels',
    origin: 'Mumbai',
    destination: 'Pune',
    destinationKey: 'Pune, India',
    hoursAhead: 28,
    durationMinutes: 210,
    duration: '3h 30m',
    pricePerPerson: 11,
    availableSeats: 32,
    vehicleClass: 'Scania AC Semi-Sleeper',
    image: 'https://images.unsplash.com/photo-1557223562-6c77ef16210f?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'bus',
    carrierName: 'Himalayan Riders',
    origin: 'Delhi',
    destination: 'Manali',
    destinationKey: 'Manali, India',
    hoursAhead: 56,
    durationMinutes: 750,
    duration: '12h 30m',
    pricePerPerson: 29,
    availableSeats: 24,
    vehicleClass: 'Mercedes-Benz Overnight AC Semi-Sleeper',
    image: 'https://images.unsplash.com/photo-1562620669-98104534c6cd?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'bus',
    carrierName: 'HRTC Bus Service',
    origin: 'Delhi',
    destination: 'Shimla',
    destinationKey: 'Shimla, India',
    hoursAhead: 54,
    durationMinutes: 510,
    duration: '8h 30m',
    pricePerPerson: 19,
    availableSeats: 29,
    vehicleClass: 'Himsuta Volvo AC Seater',
    image: 'https://images.unsplash.com/photo-1494515843206-f3117d3f51b7?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'bus',
    carrierName: 'Rajasthan Roadways',
    origin: 'Jaipur',
    destination: 'Udaipur',
    destinationKey: 'Udaipur, India',
    hoursAhead: 68,
    durationMinutes: 420,
    duration: '7h 00m',
    pricePerPerson: 17,
    availableSeats: 35,
    vehicleClass: 'Goldline Deluxe AC Seater',
    image: 'https://images.unsplash.com/photo-1509749837427-ac94a2553d0e?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },

  // Cabs (4)
  {
    type: 'cab',
    carrierName: 'Savaari Intercity Cabs',
    origin: 'Mumbai',
    destination: 'Lonavala',
    destinationKey: 'Lonavala, India',
    hoursAhead: 24,
    durationMinutes: 110,
    duration: '1h 50m',
    pricePerPerson: 38,
    availableSeats: 4,
    vehicleClass: 'Toyota Innova Crysta • AC Chauffeur Cab',
    image: 'https://images.unsplash.com/photo-1549317661-bd82d8ce0db2?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'cab',
    carrierName: 'Uber Intercity Premier',
    origin: 'Pune',
    destination: 'Mumbai',
    destinationKey: 'Mumbai, India',
    hoursAhead: 27,
    durationMinutes: 180,
    duration: '3h 00m',
    pricePerPerson: 42,
    availableSeats: 4,
    vehicleClass: 'Honda City • AC Sedan Cab',
    image: 'https://images.unsplash.com/photo-1550355291-bbee04a92027?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'cab',
    carrierName: 'Meru Outstation Cabs',
    origin: 'Delhi',
    destination: 'Jaipur',
    destinationKey: 'Jaipur, India',
    hoursAhead: 38,
    durationMinutes: 285,
    duration: '4h 45m',
    pricePerPerson: 56,
    availableSeats: 6,
    vehicleClass: 'Maruti Ertiga • AC MPV Cab',
    image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'cab',
    carrierName: 'Goa Miles Airport Transfer',
    origin: 'Goa Airport (Mopa)',
    destination: 'Goa',
    destinationKey: 'Goa, India',
    hoursAhead: 32,
    durationMinutes: 65,
    duration: '1h 05m',
    pricePerPerson: 24,
    availableSeats: 4,
    vehicleClass: 'Swift Dzire • AC Private Cab',
    image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },

  // Rental Cars (4)
  {
    type: 'rental_car',
    carrierName: 'Zoomcar Self-Drive',
    origin: 'Pune',
    destination: 'Lonavala',
    destinationKey: 'Lonavala, India',
    hoursAhead: 34,
    durationMinutes: 90,
    duration: '1h 30m (24h Rental)',
    pricePerPerson: 45,
    availableSeats: 5,
    vehicleClass: 'Mahindra XUV700 • Automatic SUV',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'rental_car',
    carrierName: 'Revv Car Rentals',
    origin: 'Goa',
    destination: 'Goa Coastal Circuit',
    destinationKey: 'Goa, India',
    hoursAhead: 44,
    durationMinutes: 120,
    duration: '24h Self-Drive Package',
    pricePerPerson: 39,
    availableSeats: 4,
    vehicleClass: 'Mahindra Thar 4x4 • Convertible SUV',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'rental_car',
    carrierName: 'Avis India Self-Drive',
    origin: 'Jaipur',
    destination: 'Udaipur',
    destinationKey: 'Udaipur, India',
    hoursAhead: 50,
    durationMinutes: 360,
    duration: '6h 00m (One-Way Rental)',
    pricePerPerson: 62,
    availableSeats: 5,
    vehicleClass: 'Hyundai Creta SX • Automatic',
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
  {
    type: 'rental_car',
    carrierName: 'Myles Mountain Rentals',
    origin: 'Shimla',
    destination: 'Manali',
    destinationKey: 'Manali, India',
    hoursAhead: 70,
    durationMinutes: 420,
    duration: '7h 00m (Hill SUV Rental)',
    pricePerPerson: 74,
    availableSeats: 7,
    vehicleClass: 'Toyota Fortuner 4WD • Hill Edition',
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
  },
];

async function seedIndianTravelData() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB:', MONGO_URI);

  let destinationsInserted = 0;
  const destinationMap = new Map();

  for (const destData of INDIAN_DESTINATIONS) {
    let dest = await Destination.findOne({ name: destData.name });
    if (!dest) {
      dest = await Destination.create(destData);
      destinationsInserted += 1;
    }
    destinationMap.set(destData.name, dest._id);
  }

  let hotelsInserted = 0;
  let hotelsUpdated = 0;

  for (const hotelData of INDIAN_HOTELS) {
    const destinationId = destinationMap.get(hotelData.destinationKey);
    const { destinationKey, ...payload } = hotelData;

    const existing = await Hotel.findOne({ name: payload.name, destinationId });
    if (!existing) {
      await Hotel.create({ ...payload, destinationId, isActive: true });
      hotelsInserted += 1;
    } else {
      const updates = {};
      if (!existing.description && payload.description) updates.description = payload.description;
      if (!existing.address && payload.address) updates.address = payload.address;
      if (!existing.location && payload.location) updates.location = payload.location;
      if (existing.availableRooms === undefined || existing.availableRooms === null) {
        updates.availableRooms = payload.availableRooms;
      }
      if (!existing.contactDetails || !existing.contactDetails.phone) {
        updates.contactDetails = payload.contactDetails;
      }
      if (existing.isAvailable === undefined || existing.isAvailable === null) {
        updates.isAvailable = payload.isAvailable;
      }
      if (!existing.images || existing.images.length === 0) {
        updates.images = payload.images;
      }
      if (Object.keys(updates).length > 0) {
        await Hotel.updateOne({ _id: existing._id }, { $set: updates });
        hotelsUpdated += 1;
      }
    }
  }

  let transportInserted = 0;
  let transportUpdated = 0;
  const baseNow = Date.now();

  for (const tData of TRANSPORT_OPTIONS) {
    const destinationId = destinationMap.get(tData.destinationKey) || null;
    const departureTime = new Date(baseNow + tData.hoursAhead * 3600000);
    const arrivalTime = new Date(departureTime.getTime() + tData.durationMinutes * 60000);

    const payload = {
      type: tData.type,
      carrierName: tData.carrierName,
      origin: tData.origin,
      destination: tData.destination,
      departureTime,
      arrivalTime,
      pricePerPerson: tData.pricePerPerson,
      destinationId,
      duration: tData.duration,
      availableSeats: tData.availableSeats,
      vehicleClass: tData.vehicleClass,
      image: tData.image,
      isAvailable: tData.isAvailable,
      isActive: true,
    };

    const existing = await Transportation.findOne({
      type: payload.type,
      carrierName: payload.carrierName,
      origin: payload.origin,
      destination: payload.destination,
    });

    if (!existing) {
      await Transportation.create(payload);
      transportInserted += 1;
    } else {
      const updates = {};
      if (!existing.duration && payload.duration) updates.duration = payload.duration;
      if (!existing.vehicleClass && payload.vehicleClass) updates.vehicleClass = payload.vehicleClass;
      if (!existing.image && payload.image) updates.image = payload.image;
      if (existing.availableSeats === undefined || existing.availableSeats === null) {
        updates.availableSeats = payload.availableSeats;
      }
      if (existing.isAvailable === undefined || existing.isAvailable === null) {
        updates.isAvailable = payload.isAvailable;
      }
      if (!existing.destinationId && payload.destinationId) {
        updates.destinationId = payload.destinationId;
      }
      // Refresh past departure timestamps if needed so live bookings remain valid
      if (!existing.departureTime || new Date(existing.departureTime).getTime() <= Date.now()) {
        updates.departureTime = departureTime;
        updates.arrivalTime = arrivalTime;
      }
      if (Object.keys(updates).length > 0) {
        await Transportation.updateOne({ _id: existing._id }, { $set: updates });
        transportUpdated += 1;
      }
    }
  }

  const totalIndianHotels = await Hotel.countDocuments({
    destinationId: { $in: Array.from(destinationMap.values()) },
    isActive: true,
  });
  const totalTransportation = await Transportation.countDocuments({ isActive: true });

  console.log('Seed summary:');
  console.log(`- Destinations inserted: ${destinationsInserted} (total Indian: ${destinationMap.size})`);
  console.log(`- Hotels inserted: ${hotelsInserted}, enriched/updated: ${hotelsUpdated} (total Indian hotels in DB: ${totalIndianHotels})`);
  console.log(`- Transportation inserted: ${transportInserted}, enriched/updated: ${transportUpdated} (total active transportation in DB: ${totalTransportation})`);

  await mongoose.disconnect();
}

seedIndianTravelData()
  .then(() => {
    console.log('Indian travel data seed completed successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
