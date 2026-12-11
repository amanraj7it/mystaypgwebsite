import { useEffect, useRef, useState } from 'react'
import { animate, useInView } from 'framer-motion'

export default function AnimatedCounter({ value, suffix = '', label }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value, {
      duration: 1.2,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [inView, value])

  return (
    <div ref={ref} className="rounded-3xl bg-white/85 backdrop-blur border border-brand-100 px-5 py-4 shadow-sm text-center">
      <p className="font-display text-2xl sm:text-3xl font-bold text-brand-950">
        {display}
        {suffix}
      </p>
      <p className="text-xs font-medium text-brand-700 mt-0.5">{label}</p>
    </div>
  )
}
