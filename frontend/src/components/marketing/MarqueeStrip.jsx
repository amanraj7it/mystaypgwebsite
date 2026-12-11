import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

const PERKS = [
  'High-Speed WiFi',
  'Veg & Non-Veg Food',
  'Lift Facility',
  '24/7 CCTV Security',
  'Hot Water Supply',
  'Balcony Rooms',
  'AC & Non-AC Options',
  'Power Backup',
  'Attached Bathrooms',
]

export default function MarqueeStrip() {
  const items = [...PERKS, ...PERKS]
  return (
    <div className="bg-[#E7DBEF]/60 text-[#49225B] py-3 overflow-hidden rounded-2xl">
      <motion.div
        className="flex items-center gap-8 whitespace-nowrap w-max"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ repeat: Infinity, ease: 'linear', duration: 28 }}
      >
        {items.map((perk, idx) => (
          <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#49225B]">
            <Sparkles className="w-3.5 h-3.5 text-[#6E3482] shrink-0" />
            <span>{perk}</span>
          </div>
        ))}
      </motion.div>
    </div>
  )
}
