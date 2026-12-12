import { useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import PublicLayout from '../../components/marketing/PublicLayout'
import { useToast } from '../../context/ToastContext'
import { ADDRESS, PHONE, PHONE_SECONDARY, WHATSAPP, WHATSAPP_SECONDARY, getWhatsAppUrl } from '../../config'

export default function ContactPage() {
  const { showToast } = useToast()
  const [form, setForm] = useState({ name: '', phone: '', building: 'Sea Breeze at OMR', message: '' })

  const submit = (e) => {
    e.preventDefault()
    const text = `Hi MyStayPG (${form.building}), my name is ${form.name} (${form.phone}). ${form.message || 'Please share room availability & visit timings.'}`
    showToast('Launching WhatsApp enquiry...')
    window.open(getWhatsAppUrl(text), '_blank', 'noopener,noreferrer')
  }

  return (
    <PublicLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Get In Touch</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-brand-950">
            Call or WhatsApp us for availability and visit details
          </h1>
          <p className="text-sm sm:text-base text-brand-700">
            Schedule a walk-in room tour in Semmancheri, OMR, Chennai or ask about 1/2/3/4 sharing tariffs.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl bg-white border border-brand-100 p-6 space-y-3 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Building 1</p>
              <h2 className="font-display text-xl font-bold text-brand-950">MyStayPG — Sea Breeze at OMR</h2>
              <p className="text-sm text-brand-700 flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-1 shrink-0 text-brand-700" />
                <span>{ADDRESS.building1}</span>
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a href={`tel:${PHONE.replace(/\s+/g, '')}`} className="btn-secondary text-xs rounded-2xl inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> {PHONE}
                </a>
                <a href={getWhatsAppUrl('Hi, enquiry for Sea Breeze at OMR.', WHATSAPP)} target="_blank" rel="noreferrer" className="btn-primary text-xs rounded-2xl inline-flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>
            </div>

            <div className="rounded-3xl bg-brand-950 text-white p-6 space-y-3 shadow-md">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">Building 2 · Now Open</p>
              <h2 className="font-display text-xl font-bold text-white">MyStayPG — Ezy Connect</h2>
              <p className="text-sm text-brand-100 flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-1 shrink-0 text-brand-400" />
                <span>{ADDRESS.building2}</span>
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a href={`tel:${PHONE_SECONDARY.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-4 py-2.5 rounded-2xl">
                  <Phone className="w-3.5 h-3.5" /> {PHONE_SECONDARY}
                </a>
                <a href={getWhatsAppUrl('Hi, enquiry for Ezy Connect at OMR.', WHATSAPP_SECONDARY)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 bg-white text-brand-950 hover:bg-brand-100 text-xs font-semibold px-4 py-2.5 rounded-2xl">
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          </div>

          <form onSubmit={submit} className="lg:col-span-7 rounded-3xl bg-white border border-brand-100 p-6 sm:p-8 space-y-4 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-brand-950">Send an Enquiry</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Full Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Your name" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-brand-950">Phone Number</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" placeholder="+91 ..." />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Preferred Building</label>
              <select value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} className="input-field">
                <option value="Sea Breeze at OMR">Building 1 — Sea Breeze at OMR</option>
                <option value="Ezy Connect">Building 2 — Ezy Connect</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-brand-950">Message / Preferred Move-In Date</label>
              <textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" placeholder="Looking for 2 sharing AC room from next month..." />
            </div>
            <button type="submit" className="btn-primary rounded-2xl inline-flex items-center gap-2 px-6 py-3.5">
              <Send className="w-4 h-4" /> Send via WhatsApp
            </button>
          </form>
        </div>

        <div className="rounded-3xl overflow-hidden border border-brand-100 bg-white shadow-sm h-80">
          <iframe
            title="MyStayPG Semmancheri OMR Chennai"
            src="https://www.google.com/maps?q=Semmancheri+OMR+Chennai&output=embed"
            className="w-full h-full border-0"
            loading="lazy"
          />
        </div>
      </motion.div>
    </PublicLayout>
  )
}
