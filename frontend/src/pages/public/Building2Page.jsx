import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, CheckCircle2, MapPin, MessageCircle, Phone } from 'lucide-react'
import PublicLayout from '../../components/marketing/PublicLayout'
import LightboxGallery from '../../components/marketing/LightboxGallery'
import { BUILDINGS, GALLERY_ITEMS, getWhatsAppUrl } from '../../config'

export default function Building2Page() {
  const building = BUILDINGS[1]
  const photos = GALLERY_ITEMS.filter((g) => g.building === 'building-2')

  return (
    <PublicLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-950">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="rounded-3xl bg-gradient-to-br from-brand-950 to-brand-700 text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xl">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block px-3.5 py-1 rounded-full bg-brand-400/30 border border-white/25 text-xs font-bold uppercase tracking-widest text-white">
              {building.badge}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">{building.name}</h1>
            <p className="text-lg font-semibold text-brand-100">“{building.tagline}”</p>
            <p className="text-sm sm:text-base text-brand-100 leading-relaxed">{building.description}</p>
            <p className="text-sm text-white flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-1 shrink-0 text-brand-400" />
              <span>{building.address}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {building.perks.map((p) => (
                <div key={p} className="flex items-center gap-2 text-sm text-white">
                  <CheckCircle2 className="w-4 h-4 text-brand-400 shrink-0" />
                  <span>{p}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={getWhatsAppUrl(`Hi, I want to enquire about rooms & bonuses at ${building.name}.`, building.whatsapp)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-white text-brand-950 hover:bg-brand-100 font-semibold px-6 py-3.5 rounded-2xl"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp Building 2
              </a>
              <a href={`tel:${building.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-2 border border-white/30 text-white hover:bg-white/10 font-semibold px-6 py-3.5 rounded-2xl">
                <Phone className="w-4 h-4" /> {building.phone}
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img src={building.coverImage} alt={building.name} className="w-full aspect-[4/3] object-cover rounded-3xl border border-white/20 shadow-lg" />
          </div>
        </div>

        <div className="rounded-3xl bg-[#14061B] text-white p-6 sm:p-10 border border-white/15">
          <LightboxGallery items={photos} dark title="Building 2 — Ezy Connect Photos" subtitle="Attached bathrooms, modern rooms, and OMR connectivity" />
        </div>
      </motion.div>
    </PublicLayout>
  )
}
