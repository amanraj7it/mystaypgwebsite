import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Maximize2, Sparkles, X } from 'lucide-react'

export default function LightboxGallery({ items, title, subtitle, dark = true }) {
  const [activeId, setActiveId] = useState(null)
  const activeIdx = items.findIndex((i) => i.id === activeId)
  const activeItem = activeIdx >= 0 ? items[activeIdx] : null

  const goNext = (e) => {
    e.stopPropagation()
    setActiveId(items[(activeIdx + 1) % items.length].id)
  }

  const goPrev = (e) => {
    e.stopPropagation()
    setActiveId(items[(activeIdx - 1 + items.length) % items.length].id)
  }

  return (
    <div className="space-y-6">
      {(title || subtitle) && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            {title && (
              <h3 className={`font-display text-xl sm:text-2xl font-bold ${dark ? 'text-white' : 'text-brand-950'}`}>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className={`text-sm ${dark ? 'text-brand-100/85' : 'text-brand-700'}`}>{subtitle}</p>
            )}
          </div>
          <span
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border ${
              dark
                ? 'bg-white/10 border-white/20 text-brand-100 backdrop-blur-sm'
                : 'bg-brand-50 border-brand-100 text-brand-700'
            }`}
          >
            {items.length} Photos · Click to Expand
          </span>
        </div>
      )}

      {/* Editorial Bento Grid (balanced spans so no orphan gaps appear) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[210px] sm:auto-rows-[220px] gap-4">
        {items.map((item, idx) => {
          const isFeatured = idx === 0 && items.length >= 4
          const remainder = items.length % 4
          const isLastTwoWide =
            items.length >= 8 && remainder === 3 && (idx === items.length - 1 || idx === items.length - 2)
          const spanClass = isFeatured
            ? 'sm:col-span-2 sm:row-span-2'
            : isLastTwoWide
              ? 'lg:col-span-2'
              : ''

          return (
            <motion.button
              key={item.id}
              type="button"
              layoutId={`gallery-card-${item.id}`}
              onClick={() => setActiveId(item.id)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              whileHover={{ y: -5, scale: 1.01 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className={`group relative overflow-hidden rounded-3xl text-left border transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${spanClass} ${
                dark
                  ? 'bg-[#1D0928] border-white/15 hover:border-brand-400/60 shadow-xl shadow-black/30 hover:shadow-[0_20px_50px_rgba(165,106,189,0.28)]'
                  : 'bg-white border-brand-100 hover:border-brand-400 shadow-sm hover:shadow-xl hover:shadow-brand-400/20'
              }`}
            >
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />

              {/* Dark Aurora Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#14061B] via-[#14061B]/35 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />

              {/* Subtle Top Glow */}
              <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                {isFeatured ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-700/80 border border-white/25 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider text-white">
                    <Sparkles className="w-3 h-3 text-brand-100" />
                    Featured View
                  </span>
                ) : (
                  <span />
                )}
                <div className="w-9 h-9 rounded-full bg-white/15 border border-white/25 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-4 h-4" />
                </div>
              </div>

              {/* Bottom Glass Caption */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 space-y-1">
                <p className={`font-display font-bold text-white leading-snug ${isFeatured ? 'text-lg sm:text-xl' : 'text-sm'}`}>
                  {item.title}
                </p>
                <p className="text-xs text-brand-100/85 line-clamp-2">{item.caption}</p>
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* Dark Aurora Lightbox Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveId(null)}
            className="fixed inset-0 z-50 bg-[#14061B]/90 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <motion.div
              layoutId={`gallery-card-${activeItem.id}`}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-3xl bg-[#1F0B2B] border border-white/20 overflow-hidden shadow-2xl shadow-brand-400/20 text-white"
            >
              <button
                type="button"
                onClick={() => setActiveId(null)}
                aria-label="Close lightbox"
                className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#14061B]/80 border border-white/20 text-white hover:bg-brand-700 flex items-center justify-center backdrop-blur-md"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="relative bg-[#14061B] aspect-[16/10]">
                <img
                  src={activeItem.src}
                  alt={activeItem.title}
                  className="w-full h-full object-contain"
                />
                {items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 border border-white/25 text-white hover:bg-brand-700 backdrop-blur-md flex items-center justify-center shadow"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 border border-white/25 text-white hover:bg-brand-700 backdrop-blur-md flex items-center justify-center shadow"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-4 bg-gradient-to-r from-[#1F0B2B] via-[#2C103C] to-[#1F0B2B] border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-brand-400 font-semibold">
                      {activeItem.buildingName}
                    </p>
                    <h4 className="font-display text-lg font-bold text-white mt-0.5">
                      {activeItem.title}
                    </h4>
                    <p className="text-sm text-brand-100 mt-1">{activeItem.caption}</p>
                  </div>
                  <span className="text-xs font-semibold text-white bg-white/10 px-3.5 py-1.5 rounded-full border border-white/20">
                    {activeIdx + 1} / {items.length}
                  </span>
                </div>

                {/* Thumbnail Strip */}
                {items.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {items.map((thumb) => (
                      <button
                        key={thumb.id}
                        type="button"
                        onClick={() => setActiveId(thumb.id)}
                        className={`shrink-0 w-14 h-10 rounded-xl overflow-hidden border-2 transition-all ${
                          thumb.id === activeItem.id
                            ? 'border-brand-400 scale-105'
                            : 'border-white/15 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={thumb.src} alt={thumb.title} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
