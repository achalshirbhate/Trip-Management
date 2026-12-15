import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Calendar, Users, Star, CheckCircle, ArrowRight, Plane, Hotel, Map } from 'lucide-react'
import { mockDestinations, mockHotels, mockPackages, mockTestimonials } from '../../utils/mockData'

export default function Home() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [date, setDate] = useState('')
  const [travelers, setTravelers] = useState(1)

  function handleSearch(e) {
    e.preventDefault()
    navigate(`/explore?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1800&q=80')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-sky-900/70 via-sky-900/50 to-sky-900/70" />
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm border border-white/30 text-white text-sm px-4 py-2 rounded-full mb-6">
            <Plane className="w-4 h-4" /> Your Next Adventure Awaits
          </div>
          <h1 className="text-3xl sm:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
            Explore the World,<br /><span className="text-sky-300">Your Way.</span>
          </h1>
          <p className="text-sky-100 text-xl mb-10 max-w-2xl mx-auto">
            Discover destinations, plan trips, book hotels & transport — all from one beautiful platform.
          </p>

          {/* Search box */}
          <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-2xl p-3 sm:p-4 flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto">
            <div className="flex items-center gap-2 flex-1 min-w-0 border border-sky-100 rounded-xl px-3 py-2">
              <MapPin className="w-5 h-5 text-sky-400 shrink-0" />
              <input
                className="flex-1 min-w-0 outline-none text-slate-700 placeholder-slate-400 text-sm"
                placeholder="Where do you want to go?"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 border border-sky-100 rounded-xl px-3 py-2 sm:w-44 min-w-0">
              <Calendar className="w-5 h-5 text-sky-400 shrink-0" />
              <input type="date" className="outline-none text-slate-700 text-sm w-full min-w-0" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="flex items-center gap-2 border border-sky-100 rounded-xl px-3 py-2 sm:w-36 min-w-0">
              <Users className="w-5 h-5 text-sky-400 shrink-0" />
              <input type="number" min="1" className="outline-none text-slate-700 text-sm w-full min-w-0" value={travelers} onChange={e => setTravelers(e.target.value)} placeholder="Travelers" />
            </div>
            <button type="submit" className="bg-sky-500 hover:bg-sky-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap">
              <Search className="w-4 h-4" /> Search
            </button>
          </form>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-sky-600 py-10">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6 text-center text-white">
          {[['500+', 'Destinations'], ['50K+', 'Happy Travelers'], ['1200+', 'Hotels'], ['98%', 'Satisfaction']].map(([v, l]) => (
            <div key={l}>
              <div className="text-3xl font-bold">{v}</div>
              <div className="text-sky-200 text-sm mt-1">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="text-sky-500 font-semibold text-sm uppercase tracking-wider">Trending Now</span>
            <h2 className="text-4xl font-bold text-slate-900 mt-2">Popular Destinations</h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">Handpicked destinations loved by thousands of travelers worldwide.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mockDestinations.slice(0, 4).map(dest => (
              <button
                key={dest.id}
                onClick={() => navigate(`/destinations/${dest.id}`)}
                className="group relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow cursor-pointer text-left"
              >
                <div className="relative h-64 overflow-hidden">
                  <img src={dest.images[0]} alt={dest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-4 text-white">
                    <div className="flex items-center gap-1 text-sky-300 text-xs mb-1"><MapPin className="w-3 h-3" />{dest.name.split(',')[1]?.trim() || dest.country}</div>
                    <h3 className="font-bold text-lg leading-tight">{dest.name.split(',')[0]}</h3>
                    <p className="text-sky-200 text-sm mt-1">From ${dest.estimatedCost.toLocaleString()}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="text-center mt-10">
            <button onClick={() => navigate('/explore')} className="inline-flex items-center gap-2 border-2 border-sky-500 text-sky-600 hover:bg-sky-500 hover:text-white font-semibold px-8 py-3 rounded-xl transition-colors">
              View All Destinations <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="py-20 bg-sky-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="text-sky-500 font-semibold text-sm uppercase tracking-wider">Where to Stay</span>
            <h2 className="text-4xl font-bold text-slate-900 mt-2">Featured Hotels</h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">Handpicked accommodations from luxurious resorts to cozy boutique stays.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockHotels.slice(0, 6).map(hotel => (
              <div key={hotel.id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-shadow overflow-hidden group">
                <div className="h-48 overflow-hidden">
                  <img src={hotel.images[0]} alt={hotel.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-slate-800">{hotel.name}</h3>
                    <div className="flex items-center gap-1 text-amber-400">
                      {'★'.repeat(hotel.starRating)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 mb-3">
                    {hotel.facilities.slice(0, 3).map(f => (
                      <span key={f} className="text-xs bg-sky-50 text-sky-700 px-2 py-1 rounded-full">{f}</span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-bold text-sky-600">${hotel.pricePerNight}</span>
                      <span className="text-slate-400 text-sm"> / night</span>
                    </div>
                    <button onClick={() => navigate('/hotels')} className="bg-sky-500 hover:bg-sky-600 text-white text-sm px-4 py-2 rounded-lg transition-colors">Book Now</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Travel Packages */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="text-sky-500 font-semibold text-sm uppercase tracking-wider">Best Deals</span>
            <h2 className="text-4xl font-bold text-slate-900 mt-2">Popular Packages</h2>
            <p className="text-slate-500 mt-3 max-w-xl mx-auto">All-inclusive packages with everything taken care of for you.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {mockPackages.map(pkg => (
              <div key={pkg.id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-shadow overflow-hidden border border-sky-100 group">
                <div className="relative h-48 overflow-hidden">
                  <img src={pkg.image} alt={pkg.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <span className="absolute top-3 right-3 bg-sky-500 text-white text-xs font-bold px-2 py-1 rounded-full">{pkg.duration}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-slate-800 mb-2">{pkg.title}</h3>
                  <p className="text-slate-500 text-sm mb-3 line-clamp-2">{pkg.description}</p>
                  <div className="flex flex-wrap gap-1 mb-4">
                    {pkg.includes.map(i => <span key={i} className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3" />{i}</span>)}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xl font-bold text-sky-600">${pkg.price.toLocaleString()}</span>
                      <span className="text-slate-400 text-xs"> / person</span>
                    </div>
                    <button onClick={() => navigate('/trips/new')} className="bg-sky-500 hover:bg-sky-600 text-white text-sm px-3 py-2 rounded-lg transition-colors">Book</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-20 bg-sky-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-14">
            <span className="text-sky-500 font-semibold text-sm uppercase tracking-wider">Why Us</span>
            <h2 className="text-4xl font-bold text-slate-900 mt-2">Why Choose WanderWay?</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: <Plane className="w-7 h-7" />, title: 'All-in-One Platform', desc: 'Flights, trains, buses, hotels, and itineraries — plan your entire trip without leaving the app.' },
              { icon: <Map className="w-7 h-7" />, title: 'Smart Itinerary Builder', desc: 'Build day-by-day schedules with activities, attractions, and timings in minutes.' },
              { icon: <Hotel className="w-7 h-7" />, title: 'Curated Hotels', desc: 'Hand-verified hotel listings with accurate photos, real ratings, and transparent pricing.' },
              { icon: <CheckCircle className="w-7 h-7" />, title: 'Budget Tracker', desc: 'Real-time budget calculator that keeps your spending in check as you plan and book.' },
              { icon: <Star className="w-7 h-7" />, title: 'Best Price Guarantee', desc: 'We compare hundreds of options to ensure you always get the best deal available.' },
              { icon: <Users className="w-7 h-7" />, title: '24/7 Support', desc: 'Our travel experts are always on standby to help you before, during, and after your trip.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-14 h-14 bg-sky-100 rounded-2xl flex items-center justify-center text-sky-600 mb-4">{icon}</div>
                <h3 className="font-bold text-slate-800 text-lg mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="text-sky-500 font-semibold text-sm uppercase tracking-wider">Reviews</span>
            <h2 className="text-4xl font-bold text-slate-900 mt-2">What Our Travelers Say</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockTestimonials.slice(0, 3).map(t => (
              <div key={t.id} className="bg-sky-50 rounded-2xl p-6 border border-sky-100">
                <div className="flex text-amber-400 mb-3">{'★'.repeat(t.rating)}</div>
                <p className="text-slate-600 text-sm leading-relaxed mb-5 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full object-cover" />
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{t.name}</p>
                    <p className="text-slate-500 text-xs">{t.location}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 bg-gradient-to-r from-sky-600 to-sky-800 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Start Your Adventure?</h2>
          <p className="text-sky-200 text-lg mb-8">Join thousands of travelers who plan smarter with WanderWay.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/register')} className="bg-white text-sky-700 font-bold px-8 py-4 rounded-xl hover:bg-sky-50 transition-colors">Get Started Free</button>
            <button onClick={() => navigate('/explore')} className="border-2 border-white text-white font-bold px-8 py-4 rounded-xl hover:bg-white/10 transition-colors">Explore Destinations</button>
          </div>
        </div>
      </section>
    </div>
  )
}
