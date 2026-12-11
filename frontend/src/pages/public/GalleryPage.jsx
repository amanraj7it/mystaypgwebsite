import { useState } from 'react'
import { motion } from 'framer-motion'
import PublicLayout from '../../components/marketing/PublicLayout'
import LightboxGallery from '../../components/marketing/LightboxGallery'
import { GALLERY_ITEMS } from '../../config'

export default function GalleryPage() {
  const [filter, setFilter] = useState('all')
  const items = filter === 'all' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((g) => g.building === filter)

  return (
    <PublicLayout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="relative overflow-hidden bg-[#F5EBFA] text-[#49225B] py-14 sm:py-20"
      >
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-700">MyStayPG Showcase</p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-brand-950">Photo Gallery</h1>
              <p className="text-sm text-brand-700">
                Explore rooms, balconies, bathrooms, and building exteriors across both OMR properties.
              </p>
            </div>
            <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-brand-100 border border-brand-400/30">
              {[
                { id: 'all', label: `All Photos (${GALLERY_ITEMS.length})` },
                { id: 'building-1', label: 'Building 1 · Sea Breeze' },
                { id: 'building-2', label: 'Building 2 · Ezy Connect' },
              ].map((tab) => {
                const active = filter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className="relative px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
                  >
                    {active && (
                      <motion.span
                        layoutId="gallery-page-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-700 to-brand-400 shadow"
                      />
                    )}
                    <span className={`relative z-10 ${active ? 'text-white' : 'text-brand-950 hover:text-brand-700'}`}>
                      {tab.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <LightboxGallery items={items} dark />
        </div>
      </motion.div>
    </PublicLayout>
  )
}
