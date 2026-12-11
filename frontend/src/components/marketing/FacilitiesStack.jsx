import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Building2, ShieldCheck, UtensilsCrossed, Wifi } from 'lucide-react'

const FACILITY_CARDS = [
  {
    icon: Wifi,
    title: 'High-Speed Wi-Fi & Power Backup',
    subtitle: 'Enterprise fiber internet across every floor paired with uninterrupted backup power for seamless WFH and study.',
    tags: ['Fiber Wi-Fi', 'Power Backup', 'WFH Ready'],
    glow: 'radial-gradient(circle at 12% 88%, rgba(165, 106, 189, 0.85) 0%, rgba(110, 52, 130, 0.65) 42%, rgba(73, 34, 91, 0.98) 80%)',
  },
  {
    icon: Building2,
    title: 'AC & Non-AC Rooms with Balconies',
    subtitle: 'Choose split AC suites or cross-ventilated Non-AC rooms with private balconies, lift access, and hot water.',
    tags: ['AC & Non-AC', 'Balcony Rooms', 'Passenger Lift', 'Hot Water'],
    glow: 'radial-gradient(circle at 14% 86%, rgba(231, 219, 239, 0.45) 0%, rgba(165, 106, 189, 0.65) 40%, rgba(73, 34, 91, 0.98) 80%)',
  },
  {
    icon: UtensilsCrossed,
    title: 'Daily Veg & Non-Veg Dining + Laundry',
    subtitle: 'Fresh home-style breakfast, lunch, and dinner served daily alongside automatic washing machines and housekeeping.',
    tags: ['3 Daily Meals', 'Veg & Non-Veg', 'Washing Machine'],
    glow: 'radial-gradient(circle at 12% 86%, rgba(110, 52, 130, 0.95) 0%, rgba(165, 106, 189, 0.55) 44%, rgba(73, 34, 91, 0.98) 82%)',
  },
  {
    icon: ShieldCheck,
    title: '24/7 CCTV Security & Bike Parking',
    subtitle: 'Round-the-clock HD surveillance across entrances and corridors, dedicated two-wheeler parking, and on-site warden support.',
    tags: ['24/7 CCTV', 'Bike Parking', 'Warden Support'],
    glow: 'radial-gradient(circle at 14% 88%, rgba(165, 106, 189, 0.82) 0%, rgba(110, 52, 130, 0.62) 42%, rgba(73, 34, 91, 0.98) 80%)',
  },
]

function StackCard({ card, index, total, progress }) {
  const Icon = card.icon
  const targetScale = 1 - (total - index) * 0.03
  const start = index / total
  const scale = useTransform(progress, [start, 1], [1, targetScale])

  return (
    <div
      className="sticky flex justify-center"
      style={{ top: `calc(96px + ${index * 22}px)` }}
    >
      <motion.article
        style={{
          scale,
          background: card.glow,
        }}
        whileHover={{ y: -4 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="relative w-full max-w-4xl min-h-[290px] sm:min-h-[330px] rounded-3xl border border-[#A56ABD]/40 shadow-2xl shadow-[#49225B]/50 overflow-hidden p-8 sm:p-11 flex flex-col justify-between text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            <div className="absolute w-48 h-48 rounded-full bg-[#A56ABD]/25 blur-2xl" />
            <Icon
              strokeWidth={1.1}
              className="relative w-36 h-36 sm:w-48 sm:h-48 text-white/15 drop-shadow-[0_12px_28px_rgba(165,106,189,0.5)]"
            />
          </div>
        </div>

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="space-y-2.5 max-w-lg">
            <h3 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {card.title}
            </h3>
            <p className="text-sm text-[#E7DBEF] leading-relaxed">
              {card.subtitle}
            </p>
          </div>
          <span className="shrink-0 font-display text-xs font-bold tracking-widest text-[#E7DBEF] bg-white/10 border border-white/20 px-3 py-1 rounded-full backdrop-blur-sm">
            0{index + 1} / 0{total}
          </span>
        </div>

        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 pt-10">
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-white">
            <Icon className="w-5 h-5" />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {card.tags.map((tag) => (
              <span
                key={tag}
                className="px-3.5 py-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur-sm text-xs font-medium text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </motion.article>
    </div>
  )
}

export default function FacilitiesStack() {
  const containerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  return (
    <section
      id="facilities"
      className="relative text-white pt-20 pb-56 sm:pt-24"
      style={{
        background:
          'linear-gradient(180deg, #49225B 0%, #49225B calc(100% - 224px), #6E3482 calc(100% - 168px), #A56ABD calc(100% - 112px), #E7DBEF calc(100% - 56px), #F5EBFA 100%)',
      }}
    >
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          className="text-center max-w-xl mx-auto space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-widest text-[#A56ABD]">Everything Included</p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white">Thoughtful Daily Facilities</h2>
          <p className="text-sm sm:text-base text-[#E7DBEF]">
            All essentials bundled seamlessly into one transparent monthly stay.
          </p>
        </motion.div>

        <div ref={containerRef} className="space-y-10 pb-4">
          {FACILITY_CARDS.map((card, idx) => (
            <StackCard
              key={card.title}
              card={card}
              index={idx}
              total={FACILITY_CARDS.length}
              progress={scrollYProgress}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
