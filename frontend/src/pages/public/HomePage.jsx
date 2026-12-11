import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Building2,
  Bus,
  CheckCircle2,
  Compass,
  Gift,
  GraduationCap,
  Landmark,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import PublicLayout from '../../components/marketing/PublicLayout'
import AnimatedCounter from '../../components/marketing/AnimatedCounter'
import MarqueeStrip from '../../components/marketing/MarqueeStrip'
import FacilitiesStack from '../../components/marketing/FacilitiesStack'
import HeroMotionBackdrop from '../../components/marketing/HeroMotionBackdrop'
import PublicNav from '../../components/marketing/PublicNav'
import LightboxGallery from '../../components/marketing/LightboxGallery'
import FaqAccordion from '../../components/marketing/FaqAccordion'
import WaveDivider from '../../components/marketing/WaveDivider'
import { useToast } from '../../context/ToastContext'
import {
  BUILDINGS,
  GALLERY_ITEMS,
  PHONE,
  PHONE_SECONDARY,
  ROOM_PHOTOS,
  getWhatsAppUrl,
} from '../../config'

const ROOM_TYPES = [
  {
    sharing: '1 Sharing',
    subtitle: 'Private Single Suite',
    desc: 'Complete privacy with personal wardrobe, study desk, and AC / Non-AC options.',
  },
  {
    sharing: '2 Sharing',
    subtitle: 'Twin Comfort Room',
    desc: 'Spacious twin-bed layout ideal for IT professionals and college roommates.',
  },
  {
    sharing: '3 Sharing',
    subtitle: 'Triple Airy Room',
    desc: 'Well-ventilated triple sharing with individual lockers and attached bath options.',
  },
  {
    sharing: '4 Sharing',
    subtitle: 'Value Quad Room',
    desc: 'Budget-friendly 4-bed layout with daily meals, fiber WiFi, lift & laundry.',
  },
]

const LANDMARKS = [
  { icon: Bus, title: 'Semmanchery Aalamaram Bus Stop', distance: 'Steps away from Building 2' },
  { icon: Landmark, title: 'Siruseri SIPCOT & Ozone TechnoPark', distance: '6–8 mins along OMR' },
  { icon: UtensilsCrossed, title: 'OMR Food Street & Dining Hubs', distance: 'Walkable distance' },
  { icon: GraduationCap, title: 'Sathyabama, Jeppiaar & St. Joseph’s', distance: '5–10 mins commute' },
]

const containerStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
}

export default function HomePage() {
  const { showToast } = useToast()
  const [enquiry, setEnquiry] = useState({
    name: '',
    phone: '',
    building: 'Sea Breeze at OMR',
    roomType: '2 Sharing (AC)',
  })
  const [galleryTab, setGalleryTab] = useState('building-1')

  // Curated 5-photo showcase per building on Home (keeps gallery symmetrical & airy; full 16 photos live at /gallery)
  const b1Gallery = GALLERY_ITEMS.filter((g) => g.building === 'building-1')
  const b2Gallery = GALLERY_ITEMS.filter((g) => g.building === 'building-2')
  const activeGalleryItems =
    galleryTab === 'building-1' ? b1Gallery.slice(0, 5) : b2Gallery.slice(0, 5)

  const handleEnquirySubmit = (e) => {
    e.preventDefault()
    const msg = `Hi MyStayPG, I am ${enquiry.name} (${enquiry.phone}). Interested in ${enquiry.roomType} at ${enquiry.building}. Please share rent & availability.`
    showToast('Opening WhatsApp with your enquiry details!')
    window.open(getWhatsAppUrl(msg), '_blank', 'noopener,noreferrer')
    setEnquiry({ name: '', phone: '', building: 'Sea Breeze at OMR', roomType: '2 Sharing (AC)' })
  }

  return (
    <PublicLayout showNav={false}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
        {/* 2. HERO SECTION — Clean, Airy, High-Contrast */}
        <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#49225B] via-[#6E3482] to-[#A56ABD] py-8 sm:py-12">
          <HeroMotionBackdrop />
          <div className="relative max-w-6xl mx-auto rounded-[2.5rem] overflow-hidden border border-white/25 bg-white/10 backdrop-blur-2xl shadow-2xl shadow-[#49225B]/25">
            <PublicNav embedded />
            <div className="relative max-w-6xl mx-auto px-5 sm:px-10 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
              <motion.div
                variants={containerStagger}
                initial="hidden"
                animate="show"
                className="relative z-10 lg:col-span-7 space-y-7"
              >
              <motion.div variants={fadeUp}>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold uppercase tracking-widest text-[#E7DBEF]">
                  <Sparkles className="w-3.5 h-3.5 text-[#A56ABD]" />
                  Premium PG Living • OMR • Semmancheri
                </span>
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.06]"
              >
                Sea Breeze at OMR
              </motion.h1>

              <motion.p
                variants={fadeUp}
                className="text-base sm:text-lg text-[#E7DBEF] max-w-xl leading-relaxed"
              >
                Boutique paying guest living in Semmancheri, Chennai — airy rooms near the bus stop with quick access to
                Siruseri IT Park, Ozone TechnoPark, and leading colleges.
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4">
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 bg-[#F5EBFA] hover:bg-[#E7DBEF] text-[#49225B] font-semibold px-7 py-4 rounded-full shadow-lg transition-all"
                >
                  <MessageCircle className="w-5 h-5" />
                  WhatsApp Enquiry
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  href="#rooms"
                  className="inline-flex items-center gap-2 bg-white/10 border border-white/25 hover:bg-white/20 text-white font-semibold px-7 py-4 rounded-full transition-colors"
                >
                  Explore Rooms
                  <ArrowRight className="w-4 h-4" />
                </motion.a>
              </motion.div>

              <motion.div
                variants={fadeUp}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm font-medium text-[#E7DBEF]"
              >
                <span>1 / 2 / 3 / 4 Sharing</span>
                <span className="text-[#A56ABD]">•</span>
                <span>AC & Non-AC</span>
                <span className="text-[#A56ABD]">•</span>
                <span className="inline-flex items-center gap-1.5 text-white font-semibold">
                  <Gift className="w-4 h-4 text-[#A56ABD]" />
                  ₹1,000 Joining & Referral Bonus
                </span>
              </motion.div>
              </motion.div>

              {/* Right Visual + Clean Stats */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="relative z-10 lg:col-span-5 space-y-5"
              >
                <div className="rounded-[2rem] bg-white/15 p-2.5 border border-white/35 backdrop-blur-xl shadow-xl">
                  <img
                    src="/images/real/img-5499.jpg"
                    alt="MyStayPG Sea Breeze at OMR exterior view"
                    className="w-full aspect-[4/3] rounded-[1.25rem] object-cover"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <AnimatedCounter value={2} label="Buildings" />
                  <AnimatedCounter value={4} label="Room Types" />
                  <AnimatedCounter value={100} suffix="%" label="Ventilation" />
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* MARQUEE STRIP */}
        <MarqueeStrip />

        {/* 3. CHOOSE YOUR STAY (2 CLEAN BUILDING CARDS) */}
        <section
          id="buildings"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-28 space-y-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-xl mx-auto space-y-3"
          >
            <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Two Boutique Addresses</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-brand-950">Choose your stay</h2>
            <p className="text-sm sm:text-base text-brand-700">
              Fresh backwater airflow or doorstep OMR transit — pick the setting that fits your day.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {BUILDINGS.map((b) => (
              <motion.article
                key={b.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="rounded-[2rem] p-7 sm:p-9 flex flex-col justify-between gap-7 bg-white/55 backdrop-blur-xl text-brand-950 border border-white/80 shadow-xl shadow-brand-950/10 hover:shadow-2xl hover:shadow-brand-950/15 transition-shadow"
              >
                <div className="space-y-5">
                  <div className="relative rounded-2xl overflow-hidden aspect-[16/9]">
                    <img src={b.coverImage} alt={b.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-950/60 via-transparent to-transparent" />
                    <span
                      className="absolute top-3.5 left-3.5 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/85 backdrop-blur-md text-brand-950 border border-white/70"
                    >
                      {b.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl font-bold text-brand-950">
                      {b.name}
                    </h3>
                    <p className="text-sm font-semibold text-brand-700">
                      “{b.tagline}”
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-brand-700">
                    {b.description}
                  </p>

                  <ul className="space-y-2 pt-1">
                    {b.perks.slice(0, 4).map((perk) => (
                      <li key={perk} className="flex items-center gap-2.5 text-sm">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 text-brand-700"
                        />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-current/10 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={b.route}
                    className="inline-flex items-center gap-2 font-semibold text-sm px-6 py-3.5 rounded-full bg-gradient-to-r from-brand-950 to-brand-700 text-white hover:from-brand-700 hover:to-brand-950 transition-all"
                  >
                    {b.ctaLabel}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <span className="text-xs font-semibold text-brand-700">
                    {b.phone}
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* 4. FACILITIES STACK (4 CURATED STICKY CARDS) */}
        <WaveDivider variant="to-dark" />
        <FacilitiesStack />

        {/* 5. ROOM DETAILS + FAQ */}
        <section id="rooms" className="max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-28 space-y-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            className="flex flex-wrap items-end justify-between gap-6"
          >
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Room Configurations</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold text-brand-950">
                1, 2, 3 & 4 Sharing Options
              </h2>
              <p className="text-sm sm:text-base text-brand-700">
                AC and Non-AC variants with daily meals, fiber WiFi, and housekeeping included.
              </p>
            </div>
            <a
              href={getWhatsAppUrl('Hi MyStayPG, I would like to know the latest rent tariffs for AC and Non-AC rooms.')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-brand-950 to-brand-700 text-white text-sm font-semibold px-6 py-3.5 rounded-2xl shadow-sm hover:opacity-95"
            >
              <MessageCircle className="w-4 h-4" />
              Reach us for rent queries
            </a>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ROOM_TYPES.map((room, i) => (
              <motion.div
                key={room.sharing}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                whileHover={{ y: -6 }}
                className="rounded-3xl bg-white border border-brand-100 p-5 flex flex-col justify-between gap-5 shadow-sm hover:shadow-xl hover:shadow-brand-400/15"
              >
                <div className="space-y-4">
                  <div className="rounded-2xl overflow-hidden aspect-[16/10] bg-brand-100">
                    <img
                      src={ROOM_PHOTOS[room.sharing]}
                      alt={`${room.sharing} PG room at MyStayPG`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-brand-950">{room.sharing}</h3>
                      <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-100">
                        AC / Non-AC
                      </span>
                    </div>
                    <p className="text-xs text-brand-700 leading-relaxed">{room.desc}</p>
                  </div>
                </div>

                <a
                  href={getWhatsAppUrl(`Hi, please share rent and availability for ${room.sharing} rooms.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-brand-50 hover:bg-brand-700 text-brand-950 hover:text-white border border-brand-100 font-semibold text-xs py-3 rounded-2xl transition-colors"
                >
                  Enquire Rent
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </motion.div>
            ))}
          </div>

          <div className="max-w-3xl mx-auto pt-8 space-y-5">
            <div className="text-center space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Pricing & Stay FAQ</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-brand-950">Frequently Asked Questions</h3>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* 6. PHOTO GALLERIES (CURATED 5-PHOTO BENTO SHOWCASE) */}
        <section id="gallery" className="relative z-10 bg-[#F5EBFA] text-[#49225B] py-20 sm:py-24">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                className="flex flex-wrap items-end justify-between gap-6"
              >
                <div className="space-y-2 max-w-lg">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#6E3482]">Visual Tour</p>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#49225B]">Photo Galleries</h2>
                  <p className="text-sm sm:text-base text-[#6E3482]">
                    Curated highlights from both Semmancheri buildings.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex p-1.5 rounded-2xl bg-[#E7DBEF] border border-[#A56ABD]/30">
                    {[
                      { id: 'building-1', label: 'Sea Breeze' },
                      { id: 'building-2', label: 'Ezy Connect' },
                    ].map((tab) => {
                      const active = galleryTab === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setGalleryTab(tab.id)}
                          className="relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
                        >
                          {active && (
                            <motion.span
                              layoutId="gallery-tab-pill"
                              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                              className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-700 to-brand-400 shadow-md"
                            />
                          )}
                          <span className={`relative z-10 ${active ? 'text-white' : 'text-[#49225B] hover:text-[#6E3482]'}`}>
                            {tab.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <Link
                    to="/gallery"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#E7DBEF] hover:bg-white border border-[#A56ABD]/30 text-xs sm:text-sm font-semibold text-[#49225B] transition-colors"
                  >
                    All {GALLERY_ITEMS.length} Photos <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>

              <LightboxGallery items={activeGalleryItems} dark />
            </div>
        </section>

        {/* 7. LOCATION */}
        <section id="location" className="bg-[#F5EBFA] text-[#49225B] py-20 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Connectivity</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-brand-950">Prime OMR Location</h2>
                <p className="text-sm sm:text-base text-brand-700">
                  Minutes from IT parks, colleges, and dining along Rajiv Gandhi Salai (OMR).
                </p>
              </div>
              <a
                href="https://maps.app.goo.gl/3zQs9yCqifdvq5xAA"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-brand-700 to-brand-400 hover:from-brand-400 hover:to-brand-700 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-brand-400/20 border border-white/20 transition-all"
              >
                <MapPin className="w-4 h-4" />
                Open in Google Maps
                <ArrowRight className="w-4 h-4" />
              </a>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                className="lg:col-span-7 rounded-3xl overflow-hidden border border-brand-100 bg-white p-2 shadow-xl shadow-brand-950/10 min-h-[340px]"
              >
                <iframe
                  title="MyStayPG Semmancheri OMR Chennai Map"
                  src="https://www.google.com/maps?q=Semmancheri+OMR+Chennai&output=embed"
                  className="w-full h-full min-h-[340px] rounded-[1.25rem] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                className="lg:col-span-5 rounded-3xl bg-white border border-brand-100 p-7 sm:p-8 flex flex-col justify-between gap-6 shadow-xl shadow-brand-950/10"
              >
                <div className="flex items-center gap-2.5 text-brand-950">
                  <Compass className="w-5 h-5 text-brand-400" />
                  <h3 className="font-display text-lg font-bold text-brand-950">Nearby Landmarks</h3>
                </div>

                <div className="divide-y divide-brand-100">
                  {LANDMARKS.map((lm) => {
                    const Icon = lm.icon
                    return (
                      <div key={lm.title} className="py-4 first:pt-0 last:pb-0 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-brand-700" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-brand-950">{lm.title}</p>
                          <p className="text-xs text-brand-700 mt-0.5">{lm.distance}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 8. CONTACT SECTION */}
        <section id="contact" className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-12">
          <div className="rounded-3xl bg-gradient-to-br from-brand-950 via-brand-700 to-brand-400 p-8 sm:p-12 text-white shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-bold uppercase tracking-widest text-brand-100">Book a Visit</p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                  Call or WhatsApp us for availability and visit details
                </h2>
                <p className="text-sm sm:text-base text-brand-100 leading-relaxed">
                  Walk in for a quick room tour at Sea Breeze at OMR or Ezy Connect, or message us directly for instant bed availability.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <a
                    href={`tel:${PHONE.replace(/\s+/g, '')}`}
                    className="rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 p-4 space-y-1 transition-colors"
                  >
                    <p className="text-xs text-brand-100 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> Sea Breeze at OMR
                    </p>
                    <p className="font-display text-base font-bold text-white">{PHONE}</p>
                  </a>
                  <a
                    href={`tel:${PHONE_SECONDARY.replace(/\s+/g, '')}`}
                    className="rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 p-4 space-y-1 transition-colors"
                  >
                    <p className="text-xs text-brand-100 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> Ezy Connect
                    </p>
                    <p className="font-display text-base font-bold text-white">{PHONE_SECONDARY}</p>
                  </a>
                </div>

                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 bg-white text-brand-950 hover:bg-brand-100 font-semibold px-6 py-3.5 rounded-2xl shadow-md transition-colors"
                >
                  <MessageCircle className="w-5 h-5 text-brand-700" />
                  Chat on WhatsApp Now
                </a>
              </div>

              <form
                onSubmit={handleEnquirySubmit}
                className="lg:col-span-6 rounded-3xl bg-white text-brand-950 p-7 sm:p-9 space-y-5 shadow-lg"
              >
                <h3 className="font-display text-xl font-bold text-brand-950">Quick Room Enquiry</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-950">Your Name</label>
                    <input
                      required
                      value={enquiry.name}
                      onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                      placeholder="Full name"
                      className="input-field"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-950">Phone / WhatsApp</label>
                    <input
                      required
                      value={enquiry.phone}
                      onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                      placeholder="+91 98..."
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-950">Preferred Building</label>
                    <select
                      value={enquiry.building}
                      onChange={(e) => setEnquiry({ ...enquiry, building: e.target.value })}
                      className="input-field"
                    >
                      <option value="Sea Breeze at OMR">Building 1 — Sea Breeze at OMR</option>
                      <option value="Ezy Connect">Building 2 — Ezy Connect</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-brand-950">Room Type</label>
                    <select
                      value={enquiry.roomType}
                      onChange={(e) => setEnquiry({ ...enquiry, roomType: e.target.value })}
                      className="input-field"
                    >
                      <option>1 Sharing (AC)</option>
                      <option>1 Sharing (Non-AC)</option>
                      <option>2 Sharing (AC)</option>
                      <option>2 Sharing (Non-AC)</option>
                      <option>3 Sharing (AC)</option>
                      <option>3 Sharing (Non-AC)</option>
                      <option>4 Sharing (AC)</option>
                      <option>4 Sharing (Non-AC)</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-brand-950 to-brand-700 hover:from-brand-700 hover:to-brand-950 text-white font-semibold py-3.5 rounded-2xl transition-all"
                >
                  <Send className="w-4 h-4" />
                  Send WhatsApp Enquiry
                </button>
              </form>
            </div>
          </div>
        </section>
      </motion.div>
    </PublicLayout>
  )
}
