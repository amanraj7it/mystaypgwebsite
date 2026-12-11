export default function WaveDivider({ variant = 'to-dark' }) {
  const gradients = {
    'to-dark':
      'linear-gradient(180deg, #F5EBFA 0%, #E7DBEF 32%, #A56ABD 68%, #6E3482 88%, #49225B 100%)',
    'to-light':
      'linear-gradient(180deg, #49225B 0%, #6E3482 28%, #A56ABD 62%, #E7DBEF 86%, #F5EBFA 100%)',
    'to-accent':
      'linear-gradient(180deg, #F5EBFA 0%, #E7DBEF 38%, #A56ABD 100%)',
    'accent-to-dark':
      'linear-gradient(180deg, #A56ABD 0%, #6E3482 52%, #49225B 100%)',
  }

  return (
    <div
      aria-hidden="true"
      className="h-28 sm:h-36 w-full"
      style={{ background: gradients[variant] || gradients['to-dark'] }}
    />
  )
}
