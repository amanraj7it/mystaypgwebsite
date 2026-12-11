export default function HeroMotionBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#49225B] via-[#6E3482] to-[#A56ABD]" />
      <div className="absolute -top-32 left-[18%] h-80 w-80 rounded-full bg-[#A56ABD]/45 blur-3xl" />
      <div className="absolute -bottom-40 right-[8%] h-[30rem] w-[30rem] rounded-full bg-[#E7DBEF]/20 blur-3xl" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}
