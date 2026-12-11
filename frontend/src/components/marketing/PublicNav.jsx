import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { Building2, Menu, MessageCircle, X } from 'lucide-react'
import { getWhatsAppUrl } from '../../config'

const NAV_LINKS = [
  { label: 'Buildings', to: '/#buildings' },
  { label: 'Facilities', to: '/#facilities' },
  { label: 'Rooms', to: '/#rooms' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Location', to: '/#location' },
  { label: 'Contact', to: '/contact' },
]

export default function PublicNav({ darkHero = false, embedded = false }) {
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    return scrollY.on('change', (y) => setScrolled(y > 24))
  }, [scrollY])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  const handleNavClick = (to) => {
    setMobileOpen(false)
    if (to.startsWith('/#') && location.pathname === '/') {
      const id = to.slice(2)
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const isDarkTop = embedded || (darkHero && !scrolled)
  const headerClass = embedded
    ? 'relative z-20 w-full'
    : `sticky top-3 z-40 mx-3 sm:mx-auto max-w-6xl rounded-3xl border backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? 'bg-[#F5EBFA]/95 border-[#E7DBEF] shadow-lg shadow-[#49225B]/10'
          : isDarkTop
            ? 'bg-[#49225B]/90 border-white/20 text-white shadow-lg shadow-[#49225B]/20'
            : 'bg-white/85 border-white/80 shadow-lg shadow-[#49225B]/10'
      }`

  return (
    <header className={headerClass}>
      <div
        className={`px-4 sm:px-6 h-20 flex items-center justify-between gap-4 ${
          embedded ? 'border-b border-white/15' : ''
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E3482] rounded-xl"
        >
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform ${
              isDarkTop
                ? 'bg-white/15 border border-white/25 text-white'
                : 'bg-gradient-to-br from-[#49225B] to-[#6E3482] text-white'
            }`}
          >
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <span
              className={`font-display text-xl font-bold block leading-none ${
                isDarkTop ? 'text-white' : 'text-[#49225B]'
              }`}
            >
              MyStayPG
            </span>
            <span
              className={`text-[11px] uppercase tracking-widest font-semibold ${
                isDarkTop ? 'text-[#E7DBEF]' : 'text-[#6E3482]'
              }`}
            >
              OMR · Semmancheri
            </span>
          </div>
        </Link>

        <nav
          className={`hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-medium ${
            isDarkTop ? 'text-[#E7DBEF]' : 'text-[#49225B]'
          }`}
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => handleNavClick(item.to)}
              className={`transition-colors rounded-lg px-1 py-0.5 ${
                isDarkTop ? 'hover:text-white' : 'hover:text-[#6E3482]'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/login"
            className={`font-semibold transition-colors ${
              isDarkTop ? 'text-white hover:text-[#E7DBEF]' : 'text-[#6E3482] hover:text-[#49225B]'
            }`}
          >
            Portal
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noreferrer"
            className={`hidden sm:inline-flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-2xl shadow-sm transition-all ${
              isDarkTop
                ? 'bg-white text-[#49225B] hover:bg-[#E7DBEF]'
                : 'bg-gradient-to-r from-[#49225B] to-[#6E3482] hover:from-[#6E3482] hover:to-[#49225B] text-white'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Enquiry
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className={`lg:hidden p-2.5 rounded-xl border ${
              isDarkTop
                ? 'bg-white/10 border-white/25 text-white'
                : 'bg-white border-[#E7DBEF] text-[#49225B] hover:bg-[#E7DBEF]'
            }`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`lg:hidden overflow-hidden ${
              embedded
                ? 'bg-[#49225B] text-white border-t border-white/15 rounded-b-3xl'
                : 'bg-[#F5EBFA] text-[#49225B] border-t border-[#E7DBEF] rounded-b-3xl'
            }`}
          >
            <div className="px-4 py-4 space-y-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => handleNavClick(item.to)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    embedded
                      ? 'text-white hover:bg-white/10'
                      : 'text-[#49225B] hover:bg-[#E7DBEF]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/login"
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                  embedded
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#6E3482] hover:bg-[#E7DBEF]'
                }`}
              >
                Resident & Staff Portal
              </Link>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className={`mt-2 w-full inline-flex items-center justify-center gap-2 text-sm font-semibold px-4 py-3 rounded-2xl ${
                  embedded
                    ? 'bg-[#F5EBFA] text-[#49225B]'
                    : 'bg-gradient-to-r from-[#49225B] to-[#6E3482] text-white'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Enquiry
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
