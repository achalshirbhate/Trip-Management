export const mockDestinations = [
  {
    id: '1', name: 'Paris, France',
    description: 'The City of Light dazzles with iconic landmarks, world-class cuisine, and unmatched romantic charm.',
    images: ['https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80'],
    estimatedCost: 2500, country: 'France',
    attractions: ['Eiffel Tower', 'Louvre Museum', 'Notre-Dame Cathedral', 'Champs-Élysées'],
    activities: ['sightseeing', 'museum', 'dining', 'shopping'], isActive: true,
  },
  {
    id: '2', name: 'Bali, Indonesia',
    description: 'A tropical paradise blending lush rice terraces, spiritual temples, and stunning beaches.',
    images: ['https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80'],
    estimatedCost: 1800, country: 'Indonesia',
    attractions: ['Tanah Lot Temple', 'Ubud Monkey Forest', 'Mount Batur', 'Seminyak Beach'],
    activities: ['beach', 'hiking', 'spiritual', 'surfing'], isActive: true,
  },
  {
    id: '3', name: 'Tokyo, Japan',
    description: 'A futuristic metropolis where ancient traditions seamlessly blend with cutting-edge technology.',
    images: ['https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80'],
    estimatedCost: 3200, country: 'Japan',
    attractions: ['Shibuya Crossing', 'Senso-ji Temple', 'Mount Fuji', 'Akihabara'],
    activities: ['sightseeing', 'shopping', 'dining', 'cultural'], isActive: true,
  },
  {
    id: '4', name: 'New York, USA',
    description: 'The city that never sleeps — iconic skyline, diverse culture, and endless entertainment.',
    images: ['https://images.unsplash.com/photo-1534430480872-3498386e7856?w=800&q=80'],
    estimatedCost: 3500, country: 'USA',
    attractions: ['Statue of Liberty', 'Central Park', 'Times Square', 'Brooklyn Bridge'],
    activities: ['sightseeing', 'museum', 'shopping', 'dining'], isActive: true,
  },
  {
    id: '5', name: 'Dubai, UAE',
    description: 'A city of superlatives — the tallest buildings, luxury shopping, and desert adventures.',
    images: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=80'],
    estimatedCost: 4000, country: 'UAE',
    attractions: ['Burj Khalifa', 'Palm Jumeirah', 'Dubai Mall', 'Desert Safari'],
    activities: ['shopping', 'adventure', 'luxury', 'sightseeing'], isActive: true,
  },
  {
    id: '6', name: 'Maldives',
    description: 'Crystal-clear lagoons, overwater bungalows, and pristine coral reefs in the Indian Ocean.',
    images: ['https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&q=80'],
    estimatedCost: 5500, country: 'Maldives',
    attractions: ['Coral Reefs', 'Overwater Villas', 'Dolphin Watching', 'Snorkeling'],
    activities: ['beach', 'diving', 'luxury', 'relaxation'], isActive: true,
  },
  {
    id: '7', name: 'Swiss Alps, Switzerland',
    description: 'Majestic alpine peaks, charming villages, and world-famous skiing destinations.',
    images: ['https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80'],
    estimatedCost: 4800, country: 'Switzerland',
    attractions: ['Matterhorn', 'Lake Geneva', 'Jungfraujoch', 'Zermatt'],
    activities: ['skiing', 'hiking', 'scenic', 'adventure'], isActive: true,
  },
  {
    id: '8', name: 'Rome, Italy',
    description: 'The Eternal City brims with ancient ruins, Renaissance masterpieces, and incredible food.',
    images: ['https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&q=80'],
    estimatedCost: 2800, country: 'Italy',
    attractions: ['Colosseum', 'Vatican City', 'Trevi Fountain', 'Spanish Steps'],
    activities: ['sightseeing', 'museum', 'dining', 'cultural'], isActive: true,
  },
]

export const mockHotels = [
  { id: 'h1', name: 'Le Grand Paris Hotel', destinationId: '1', images: ['https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80'], starRating: 5, pricePerNight: 320, facilities: ['Free WiFi', 'Pool', 'Spa', 'Restaurant', 'Gym'] },
  { id: 'h2', name: 'Montmartre Boutique', destinationId: '1', images: ['https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=600&q=80'], starRating: 4, pricePerNight: 180, facilities: ['Free WiFi', 'Breakfast', 'Bar'] },
  { id: 'h3', name: 'Bali Ubud Resort', destinationId: '2', images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80'], starRating: 5, pricePerNight: 280, facilities: ['Infinity Pool', 'Spa', 'Yoga', 'Restaurant', 'Free WiFi'] },
  { id: 'h4', name: 'Seminyak Beach Villa', destinationId: '2', images: ['https://images.unsplash.com/photo-1540541338537-1220205ac580?w=600&q=80'], starRating: 4, pricePerNight: 220, facilities: ['Private Pool', 'Beach Access', 'Free WiFi'] },
  { id: 'h5', name: 'Tokyo Skyline Hotel', destinationId: '3', images: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80'], starRating: 4, pricePerNight: 250, facilities: ['Free WiFi', 'Gym', 'Business Center', 'Restaurant'] },
  { id: 'h6', name: 'Manhattan Luxury Suites', destinationId: '4', images: ['https://images.unsplash.com/photo-1587985064135-0366536eab42?w=600&q=80'], starRating: 5, pricePerNight: 450, facilities: ['Rooftop Pool', 'Spa', 'Free WiFi', 'Restaurant', 'Concierge'] },
  { id: 'h7', name: 'Burj Al Arab Tower', destinationId: '5', images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'], starRating: 5, pricePerNight: 800, facilities: ['Private Beach', 'Helicopter Pad', 'Spa', 'Multiple Restaurants'] },
  { id: 'h8', name: 'Maldives Overwater Bungalow', destinationId: '6', images: ['https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=600&q=80'], starRating: 5, pricePerNight: 950, facilities: ['Overwater Villa', 'Private Pool', 'Snorkeling', 'Butler Service'] },
  { id: 'h9', name: 'Zermatt Alpine Lodge', destinationId: '7', images: ['https://images.unsplash.com/photo-1521401830884-6c03c1c87ebb?w=600&q=80'], starRating: 4, pricePerNight: 380, facilities: ['Ski-in/Ski-out', 'Hot Tub', 'Restaurant', 'Free WiFi'] },
  { id: 'h10', name: 'Roma Antica Hotel', destinationId: '8', images: ['https://images.unsplash.com/photo-1529290130-4ca3753253ae?w=600&q=80'], starRating: 4, pricePerNight: 200, facilities: ['Rooftop Terrace', 'Free WiFi', 'Bar', 'Breakfast'] },
]

export const mockTransportation = [
  { id: 't1', type: 'flight', carrierName: 'Air France', origin: 'London', destination: 'Paris', departureTime: '2025-08-15T08:00:00', arrivalTime: '2025-08-15T10:15:00', pricePerPerson: 180 },
  { id: 't2', type: 'train', carrierName: 'Eurostar', origin: 'London', destination: 'Paris', departureTime: '2025-08-15T09:30:00', arrivalTime: '2025-08-15T13:00:00', pricePerPerson: 120 },
  { id: 't3', type: 'flight', carrierName: 'Emirates', origin: 'Dubai', destination: 'Bali', departureTime: '2025-09-01T02:00:00', arrivalTime: '2025-09-01T16:30:00', pricePerPerson: 420 },
  { id: 't4', type: 'flight', carrierName: 'Japan Airlines', origin: 'New York', destination: 'Tokyo', departureTime: '2025-10-05T11:00:00', arrivalTime: '2025-10-06T14:00:00', pricePerPerson: 850 },
  { id: 't5', type: 'flight', carrierName: 'Delta Airlines', origin: 'Los Angeles', destination: 'New York', departureTime: '2025-08-20T07:00:00', arrivalTime: '2025-08-20T15:30:00', pricePerPerson: 290 },
  { id: 't6', type: 'bus', carrierName: 'FlixBus', origin: 'Paris', destination: 'Rome', departureTime: '2025-08-25T22:00:00', arrivalTime: '2025-08-26T18:00:00', pricePerPerson: 55 },
  { id: 't7', type: 'flight', carrierName: 'Swiss Air', origin: 'London', destination: 'Zurich', departureTime: '2025-11-01T06:30:00', arrivalTime: '2025-11-01T09:15:00', pricePerPerson: 310 },
  { id: 't8', type: 'flight', carrierName: 'Alitalia', origin: 'Paris', destination: 'Rome', departureTime: '2025-09-10T14:00:00', arrivalTime: '2025-09-10T16:00:00', pricePerPerson: 150 },
  { id: 't9', type: 'train', carrierName: 'Trenitalia', origin: 'Rome', destination: 'Florence', departureTime: '2025-09-12T09:00:00', arrivalTime: '2025-09-12T10:30:00', pricePerPerson: 45 },
  { id: 't10', type: 'flight', carrierName: 'Qatar Airways', origin: 'London', destination: 'Dubai', departureTime: '2025-10-15T22:00:00', arrivalTime: '2025-10-16T08:00:00', pricePerPerson: 520 },
  { id: 't11', type: 'bus', carrierName: 'National Express', origin: 'London', destination: 'Edinburgh', departureTime: '2025-08-18T08:00:00', arrivalTime: '2025-08-18T17:00:00', pricePerPerson: 35 },
  { id: 't12', type: 'flight', carrierName: 'Singapore Airlines', origin: 'London', destination: 'Bali', departureTime: '2025-09-05T21:00:00', arrivalTime: '2025-09-06T19:00:00', pricePerPerson: 680 },
]

export const mockPackages = [
  { id: 'p1', title: 'Paris Romance Package', description: '5 nights in Paris with guided tours, Seine river cruise, and gourmet dining.', price: 1899, duration: '5 nights', image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80', includes: ['Hotel', 'Flights', 'Tours', 'Breakfast'] },
  { id: 'p2', title: 'Bali Wellness Retreat', description: '7 nights of yoga, spa treatments, and spiritual experiences in Ubud.', price: 2299, duration: '7 nights', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&q=80', includes: ['Resort', 'Yoga Classes', 'Spa', 'Meals'] },
  { id: 'p3', title: 'Tokyo Adventure', description: '6 nights exploring the neon streets, temples, and culinary wonders of Tokyo.', price: 3100, duration: '6 nights', image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&q=80', includes: ['Hotel', 'Flights', 'City Pass', 'Guide'] },
  { id: 'p4', title: 'Maldives Luxury Escape', description: '4 nights in an overwater villa with snorkeling, diving, and sunset cruises.', price: 4800, duration: '4 nights', image: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=600&q=80', includes: ['Overwater Villa', 'All-Inclusive', 'Diving', 'Transfer'] },
]

export const mockTestimonials = [
  { id: '1', name: 'Sarah Johnson', location: 'New York, USA', rating: 5, text: 'WanderWay made planning my Bali trip so effortless. The itinerary builder is incredibly intuitive and the hotel options were perfect for my budget.', avatar: 'https://i.pravatar.cc/80?img=1' },
  { id: '2', name: 'Marco Rossi', location: 'Milan, Italy', rating: 5, text: 'Booked my entire Tokyo trip through WanderWay — flights, hotel, and even a day-by-day itinerary. Everything went smoothly!', avatar: 'https://i.pravatar.cc/80?img=3' },
  { id: '3', name: 'Aisha Rahman', location: 'Dubai, UAE', rating: 4, text: 'The budget tracker saved me from overspending. I could see exactly where my money was going and adjust on the fly. Highly recommend!', avatar: 'https://i.pravatar.cc/80?img=5' },
  { id: '4', name: 'Emily Chen', location: 'Singapore', rating: 5, text: 'Cancelled a hotel booking last minute and the process was seamless. Customer experience is top-notch.', avatar: 'https://i.pravatar.cc/80?img=9' },
  { id: '5', name: 'James Mitchell', location: 'London, UK', rating: 5, text: 'The Maldives package was everything I dreamed of and more. WanderWay handles every detail so you can just enjoy the journey.', avatar: 'https://i.pravatar.cc/80?img=12' },
]
