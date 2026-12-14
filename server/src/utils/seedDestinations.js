/**
 * Seeds destination and hotel data into MongoDB from the frontend mock data.
 * Run with: node src/utils/seedDestinations.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Destination = require('../models/Destination');
const Hotel = require('../models/Hotel');

const destinations = [
  { name: 'Paris, France', description: 'The City of Light dazzles with iconic landmarks, world-class cuisine, and unmatched romantic charm.', images: ['https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80'], estimatedCost: 2500, country: 'France', attractions: ['Eiffel Tower', 'Louvre Museum', 'Notre-Dame Cathedral', 'Champs-Élysées'], activities: ['sightseeing', 'museum', 'dining', 'shopping'], isActive: true },
  { name: 'Bali, Indonesia', description: 'A tropical paradise blending lush rice terraces, spiritual temples, and stunning beaches.', images: ['https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80'], estimatedCost: 1800, country: 'Indonesia', attractions: ['Tanah Lot Temple', 'Ubud Monkey Forest', 'Mount Batur', 'Seminyak Beach'], activities: ['beach', 'hiking', 'spiritual', 'surfing'], isActive: true },
  { name: 'Tokyo, Japan', description: 'A futuristic metropolis where ancient traditions seamlessly blend with cutting-edge technology.', images: ['https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80'], estimatedCost: 3200, country: 'Japan', attractions: ['Shibuya Crossing', 'Senso-ji Temple', 'Mount Fuji', 'Akihabara'], activities: ['sightseeing', 'shopping', 'dining', 'cultural'], isActive: true },
  { name: 'New York, USA', description: 'The city that never sleeps — iconic skyline, diverse culture, and endless entertainment.', images: ['https://images.unsplash.com/photo-1534430480872-3498386e7856?w=800&q=80'], estimatedCost: 3500, country: 'USA', attractions: ['Statue of Liberty', 'Central Park', 'Times Square', 'Brooklyn Bridge'], activities: ['sightseeing', 'museum', 'shopping', 'dining'], isActive: true },
  { name: 'Dubai, UAE', description: 'A city of superlatives — the tallest buildings, luxury shopping, and desert adventures.', images: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=80'], estimatedCost: 4000, country: 'UAE', attractions: ['Burj Khalifa', 'Palm Jumeirah', 'Dubai Mall', 'Desert Safari'], activities: ['shopping', 'adventure', 'luxury', 'sightseeing'], isActive: true },
  { name: 'Maldives', description: 'Crystal-clear lagoons, overwater bungalows, and pristine coral reefs in the Indian Ocean.', images: ['https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&q=80'], estimatedCost: 5500, country: 'Maldives', attractions: ['Coral Reefs', 'Overwater Villas', 'Dolphin Watching', 'Snorkeling'], activities: ['beach', 'diving', 'luxury', 'relaxation'], isActive: true },
  { name: 'Swiss Alps, Switzerland', description: 'Majestic alpine peaks, charming villages, and world-famous skiing destinations.', images: ['https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800&q=80'], estimatedCost: 4800, country: 'Switzerland', attractions: ['Matterhorn', 'Lake Geneva', 'Jungfraujoch', 'Zermatt'], activities: ['skiing', 'hiking', 'scenic', 'adventure'], isActive: true },
  { name: 'Rome, Italy', description: 'The Eternal City brims with ancient ruins, Renaissance masterpieces, and incredible food.', images: ['https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&q=80'], estimatedCost: 2800, country: 'Italy', attractions: ['Colosseum', 'Vatican City', 'Trevi Fountain', 'Spanish Steps'], activities: ['sightseeing', 'museum', 'dining', 'cultural'], isActive: true },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const existingCount = await Destination.countDocuments();
    if (existingCount > 0) {
      console.log(`  ✓ ${existingCount} destinations already exist (skipped)`);
    } else {
      const created = await Destination.insertMany(destinations);
      console.log(`  ✓ Created ${created.length} destinations`);

      // Seed hotels linked to the created destinations
      const destMap = {};
      created.forEach(d => { destMap[d.name] = d._id; });

      const hotels = [
        { name: 'Le Grand Paris Hotel', destinationId: destMap['Paris, France'], images: ['https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80'], starRating: 5, pricePerNight: 320, facilities: ['Free WiFi', 'Pool', 'Spa', 'Restaurant', 'Gym'] },
        { name: 'Montmartre Boutique', destinationId: destMap['Paris, France'], images: ['https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=600&q=80'], starRating: 4, pricePerNight: 180, facilities: ['Free WiFi', 'Breakfast', 'Bar'] },
        { name: 'Bali Ubud Resort', destinationId: destMap['Bali, Indonesia'], images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80'], starRating: 5, pricePerNight: 280, facilities: ['Infinity Pool', 'Spa', 'Yoga', 'Restaurant', 'Free WiFi'] },
        { name: 'Seminyak Beach Villa', destinationId: destMap['Bali, Indonesia'], images: ['https://images.unsplash.com/photo-1540541338537-1220205ac580?w=600&q=80'], starRating: 4, pricePerNight: 220, facilities: ['Private Pool', 'Beach Access', 'Free WiFi'] },
        { name: 'Tokyo Skyline Hotel', destinationId: destMap['Tokyo, Japan'], images: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80'], starRating: 4, pricePerNight: 250, facilities: ['Free WiFi', 'Gym', 'Business Center', 'Restaurant'] },
        { name: 'Manhattan Luxury Suites', destinationId: destMap['New York, USA'], images: ['https://images.unsplash.com/photo-1587985064135-0366536eab42?w=600&q=80'], starRating: 5, pricePerNight: 450, facilities: ['Rooftop Pool', 'Spa', 'Free WiFi', 'Restaurant', 'Concierge'] },
        { name: 'Burj Al Arab Tower', destinationId: destMap['Dubai, UAE'], images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'], starRating: 5, pricePerNight: 800, facilities: ['Private Beach', 'Helicopter Pad', 'Spa', 'Multiple Restaurants'] },
        { name: 'Maldives Overwater Bungalow', destinationId: destMap['Maldives'], images: ['https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=600&q=80'], starRating: 5, pricePerNight: 950, facilities: ['Overwater Villa', 'Private Pool', 'Snorkeling', 'Butler Service'] },
        { name: 'Zermatt Alpine Lodge', destinationId: destMap['Swiss Alps, Switzerland'], images: ['https://images.unsplash.com/photo-1521401830884-6c03c1c87ebb?w=600&q=80'], starRating: 4, pricePerNight: 380, facilities: ['Ski-in/Ski-out', 'Hot Tub', 'Restaurant', 'Free WiFi'] },
        { name: 'Roma Antica Hotel', destinationId: destMap['Rome, Italy'], images: ['https://images.unsplash.com/photo-1529290130-4ca3753253ae?w=600&q=80'], starRating: 4, pricePerNight: 200, facilities: ['Rooftop Terrace', 'Free WiFi', 'Bar', 'Breakfast'] },
      ];
      await Hotel.insertMany(hotels);
      console.log(`  ✓ Created ${hotels.length} hotels`);
    }

    console.log('Destination seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
