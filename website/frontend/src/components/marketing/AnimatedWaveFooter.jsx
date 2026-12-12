import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { ADDRESS, PHONE, PHONE_SECONDARY, getWhatsAppUrl } from '../../config'

const FOOTER_LINKS = [
  { label: 'Buildings', to: '/building-1' },
  { label: 'Ezy Connect', to: '/building-2' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
]

export default function AnimatedWaveFooter() {
  return (
    <footer className="bg-gradient-to-b from-[#F5EBFA] via-[#A56ABD] to-[#49225B] pt-16 text-white">
      {/* Centered Foreground Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-10 flex flex-col items-center text-center space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.55 }}
          className="flex items-center gap-3.5"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#6E3482] to-[#A56ABD] border border-white/30 shadow-lg shadow-[#49225B]/40 flex items-center justify-center">
            <Building2 className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
          </div>
          <span className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(73,34,91,0.9)]">
            MyStayPG
          </span>
        </motion.div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm font-medium text-[#E7DBEF]">
          {FOOTER_LINKS.map((item) =>
            item.external ? (
              <a key={item.label} href={item.to} className="hover:text-white transition-colors">
                {item.label}
              </a>
            ) : (
              <Link key={item.label} to={item.to} className="hover:text-white transition-colors">
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <motion.a
          href={getWhatsAppUrl()}
          target="_blank"
          rel="noreferrer"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#6E3482] to-[#A56ABD] hover:from-[#A56ABD] hover:to-[#6E3482] text-white font-semibold text-sm px-7 py-3.5 rounded-2xl shadow-lg shadow-[#49225B]/35 border border-white/25 transition-all"
        >
          <MessageCircle className="w-4 h-4" />
          Book a PG Visit on WhatsApp
        </motion.a>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-3xl text-left pt-2">
          <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-4 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E7DBEF]">
              Building 1 · Sea Breeze at OMR
            </p>
            <p className="text-xs text-[#F5EBFA] flex items-start gap-2 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#E7DBEF]" />
              <span>{ADDRESS.building1}</span>
            </p>
            <a
              href={`tel:${PHONE.replace(/\s+/g, '')}`}
              className="text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:text-[#E7DBEF]"
            >
              <Phone className="w-3.5 h-3.5 text-[#E7DBEF]" /> {PHONE}
            </a>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-4 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#E7DBEF]">
              Building 2 · Ezy Connect
            </p>
            <p className="text-xs text-[#F5EBFA] flex items-start gap-2 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#E7DBEF]" />
              <span>{ADDRESS.building2}</span>
            </p>
            <a
              href={`tel:${PHONE_SECONDARY.replace(/\s+/g, '')}`}
              className="text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:text-[#E7DBEF]"
            >
              <Phone className="w-3.5 h-3.5 text-[#E7DBEF]" /> {PHONE_SECONDARY}
            </a>
          </div>
        </div>

        <div className="w-full pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E7DBEF]">
          <p>
            Semmancheri, OMR, Chennai | © {new Date().getFullYear()} MyStayPG. All Rights Reserved.
          </p>
          <div className="flex items-center gap-2.5">
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-[#6E3482] flex items-center justify-center transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
            <a
              href={`tel:${PHONE.replace(/\s+/g, '')}`}
              aria-label="Call MyStayPG"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-[#6E3482] flex items-center justify-center transition-colors"
            >
              <Phone className="w-4 h-4" />
            </a>
            <a
              href="mailto:mystaypg.chennai@gmail.com"
              aria-label="Email MyStayPG"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-[#6E3482] flex items-center justify-center transition-colors"
            >
              <Mail className="w-4 h-4" />
            </a>
            <Link
              to="/gallery"
              aria-label="Gallery"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-[#6E3482] flex items-center justify-center transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
