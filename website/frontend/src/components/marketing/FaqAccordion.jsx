import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

const ITEMS = [
  {
    q: 'What are the room sharing options and AC availability?',
    a: 'We offer 1, 2, 3, and 4 sharing rooms across both buildings in both AC and Non-AC variants. Building 2 (Ezy Connect) features attached bathrooms in every room.',
  },
  {
    q: 'What is included in the monthly rent?',
    a: 'Monthly rent includes accommodation, daily Veg & Non-Veg meals (breakfast, lunch, and dinner), high-speed WiFi, housekeeping, washing machine access, lift, power backup, and 24/7 CCTV security.',
  },
  {
    q: 'What is the joining bonus and referral bonus?',
    a: 'New residents at Ezy Connect can avail a ₹1,000 Joining Bonus, and existing residents earn a ₹1,000 Referral Bonus for each friend who checks in.',
  },
  {
    q: 'How do I check current rent tariffs and bed availability?',
    a: 'Tariffs vary by sharing type and AC/Non-AC choice (starting from ₹7,500/month onwards). Tap "WhatsApp Enquiry" or call us directly for real-time bed availability and a site visit.',
  },
]

export default function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState(0)

  return (
    <div className="space-y-3">
      {ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx
        return (
          <div
            key={item.q}
            className="rounded-3xl bg-white border border-brand-100 overflow-hidden shadow-sm"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
            >
              <span className="font-display text-sm sm:text-base font-bold text-brand-950">
                {item.q}
              </span>
              <motion.span
                animate={{ rotate: isOpen ? 180 : 0 }}
                transition={{ duration: 0.25 }}
                className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0"
              >
                <ChevronDown className="w-4 h-4" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <p className="px-6 pb-5 text-sm text-brand-700 leading-relaxed">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
