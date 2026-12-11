import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Building2, MessageCircle } from 'lucide-react'
import { getWhatsAppUrl } from '../../config'
import AnimatedWaveFooter from './AnimatedWaveFooter'
import PublicNav from './PublicNav'

export default function PublicLayout({ children, darkHero = false, showNav = true }) {
  const [showIntro, setShowIntro] = useState(() => !sessionStorage.getItem('mystaypg_intro_seen'))

  useEffect(() => {
    if (!showIntro) return
    const timer = setTimeout(() => {
      setShowIntro(false)
      sessionStorage.setItem('mystaypg_intro_seen', '1')
    }, 700)
    return () => clearTimeout(timer)
  }, [showIntro])

  return (
    <div className="min-h-screen bg-[#F5EBFA] text-[#49225B] flex flex-col relative overflow-x-clip">
      {/* Subtle Page-Load Intro Overlay */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
            className="fixed inset-0 z-50 bg-gradient-to-br from-[#49225B] via-[#6E3482] to-[#A56ABD] flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center gap-3 text-white"
            >
              <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center backdrop-blur-sm">
                <Building2 className="w-7 h-7 text-white" />
              </div>
              <p className="font-display text-2xl font-bold tracking-tight">MyStayPG</p>
              <p className="text-xs uppercase tracking-[0.25em] text-[#E7DBEF]">Semmancheri · OMR</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showNav && <PublicNav darkHero={darkHero} />}

      <main className="flex-1">{children}</main>

      <AnimatedWaveFooter />

      {/* Fixed Bottom-Right Floating WhatsApp Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <span className="absolute inset-0 rounded-full bg-[#A56ABD] animate-ping opacity-40" />
        <motion.a
          href={getWhatsAppUrl()}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp with MyStayPG"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.96 }}
          className="relative flex items-center gap-2.5 bg-gradient-to-r from-[#49225B] to-[#6E3482] text-white px-4 py-3.5 rounded-full shadow-lg border border-[#A56ABD]/50 font-semibold text-sm"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">WhatsApp Us</span>
        </motion.a>
      </div>
    </div>
  )
}
