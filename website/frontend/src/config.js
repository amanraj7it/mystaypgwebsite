// Central contact, WhatsApp, and building configuration for MyStayPG.
// Update PHONE, WHATSAPP, or ADDRESS values here to reflect across the entire site.

export const PHONE = '+91 98416 47318'
export const PHONE_SECONDARY = '+91 73972 23436'
export const PORTAL_URL = import.meta.env.VITE_PORTAL_URL || 'http://localhost:5173/login'

export const WHATSAPP = '919841647318'
export const WHATSAPP_SECONDARY = '917397223436'

export const ADDRESS = {
  building1: 'Manavalan Garden, Plot No. 3, Majestic Layout, Semmancheri, OMR, Chennai, Tamil Nadu 600119',
  building2: '1/198A, Aalamaram Bus Stop, OMR, Rajiv Gandhi Salai (Opp. TATA Showroom), Semmancheri, Chennai 600119',
}

export function getWhatsAppUrl(
  message = 'Hi MyStayPG, I would like to enquire about room availability and rent details in Semmancheri, OMR.',
  number = WHATSAPP,
) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export const ROOM_PHOTOS = {
  '1 Sharing': '/images/real/1-sharing.jpeg',
  '2 Sharing': '/images/real/2-sharing.jpg',
  '3 Sharing': '/images/real/3-sharing.jpeg',
  '4 Sharing': '/images/real/4-sharing.jpg',
}

export const BUILDINGS = [
  {
    id: 'building-1',
    route: '/building-1',
    badge: 'BUILDING 1 · NOW OPEN',
    name: 'MyStayPG — Sea Breeze at OMR',
    tagline: 'Fresh Air. Open Spaces. Better Living.',
    description:
      'Uniquely positioned with three sides open to the road and overlooking scenic backwaters for abundant natural light and effortless cross-ventilation.',
    address: ADDRESS.building1,
    phone: PHONE,
    whatsapp: WHATSAPP,
    coverImage: '/images/real/img-5499.jpg',
    perks: [
      'Excellent cross-ventilation',
      'Abundant natural light',
      'Scenic backwater view',
      'High-speed WiFi',
      'Lift facility',
      'Veg & Non-Veg food',
    ],
    ctaLabel: 'View Room Details',
  },
  {
    id: 'building-2',
    route: '/building-2',
    badge: 'NOW OPEN · BUILDING 2',
    name: 'MyStayPG — Ezy Connect',
    tagline: 'Step Out. Catch Your Bus. Reach Your Destination.',
    description:
      'Located just steps away from Semmanchery Aalamaram Bus Stop on OMR, built for effortless daily commutes to IT parks and leading colleges.',
    address: ADDRESS.building2,
    phone: PHONE_SECONDARY,
    whatsapp: WHATSAPP_SECONDARY,
    coverImage: '/images/real/building2-1.jpeg',
    perks: [
      'Near colleges, Siruseri IT Park & Ozone TechnoPark',
      'Steps from OMR Food Street & Aalamaram Bus Stop',
      'Attached bathroom in every room',
      '₹1,000 joining bonus',
      '₹1,000 referral bonus',
    ],
    ctaLabel: 'View Building 2 Photos',
  },
]

export const GALLERY_ITEMS = [
  {
    id: 'b1-img-5499',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Sea Breeze at OMR Exterior',
    caption: 'Three-sides open building frontage in Semmancheri, OMR.',
    src: '/images/real/img-5499.jpg',
  },
  {
    id: 'b1-facade-1',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Building Elevation & Surroundings',
    caption: 'Open residential street view with natural airflow.',
    src: '/images/real/1.jpeg',
  },
  {
    id: 'b1-balcony-1',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Scenic Backwater Balcony View',
    caption: 'Fresh breeze and open backwater views right from the property.',
    src: '/images/real/balcony-view.jpg',
  },
  {
    id: 'b1-balcony-2',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Balcony Sit-Out & Natural Light',
    caption: 'Sunlit open balcony corridor for cross-ventilation.',
    src: '/images/real/balcony-view-2.jpg',
  },
  {
    id: 'b1-rm01',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Furnished Resident Room — View 1',
    caption: 'Clean, airy furnished bedroom with comfortable bedding.',
    src: '/images/real/rm01.jpg',
  },
  {
    id: 'b1-rm02',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Furnished Resident Room — View 2',
    caption: 'Spacious sharing setup with storage and bright lighting.',
    src: '/images/real/rm02.jpg',
  },
  {
    id: 'b1-rm03',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Furnished Resident Room — View 3',
    caption: 'Well-ventilated rooms ready for immediate move-in.',
    src: '/images/real/rm03.jpg',
  },
  {
    id: 'b1-br02',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Room Interior & Storage',
    caption: 'Organized wardrobes and personal space for each resident.',
    src: '/images/real/br02.jpg',
  },
  {
    id: 'b1-br03',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Room Comfort & Ventilation',
    caption: 'Cross-ventilated layout built for everyday comfort.',
    src: '/images/real/br03.jpg',
  },
  {
    id: 'b1-restroom',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Modern Restroom & Bath',
    caption: 'Clean tiled bathrooms with hot water geyser supply.',
    src: '/images/real/rest-room.jpg',
  },
  {
    id: 'b1-washbasin',
    building: 'building-1',
    buildingName: 'Building 1 — Sea Breeze at OMR',
    title: 'Wash Basin & Utility Area',
    caption: 'Daily sanitized wash area with modern fittings.',
    src: '/images/real/washbasin.jpg',
  },
  {
    id: 'b2-main',
    building: 'building-2',
    buildingName: 'Building 2 — Ezy Connect',
    title: 'MyStayPG — Ezy Connect Showcase',
    caption: 'Steps from Semmanchery Aalamaram Bus Stop with attached bathroom in every room.',
    src: '/images/real/building2-1.jpeg',
  },
  {
    id: 'b2-1sharing',
    building: 'building-2',
    buildingName: 'Building 2 — Ezy Connect',
    title: '1 Sharing Private Room',
    caption: 'Single occupancy suite available in AC and Non-AC.',
    src: '/images/real/1-sharing.jpeg',
  },
  {
    id: 'b2-2sharing',
    building: 'building-2',
    buildingName: 'Building 2 — Ezy Connect',
    title: '2 Sharing Room',
    caption: 'Twin sharing accommodation with attached bath and WiFi.',
    src: '/images/real/2-sharing.jpg',
  },
  {
    id: 'b2-3sharing',
    building: 'building-2',
    buildingName: 'Building 2 — Ezy Connect',
    title: '3 Sharing Room',
    caption: 'Spacious three-bed configuration near Siruseri IT Park.',
    src: '/images/real/3-sharing.jpeg',
  },
  {
    id: 'b2-4sharing',
    building: 'building-2',
    buildingName: 'Building 2 — Ezy Connect',
    title: '4 Sharing Value Room',
    caption: 'Comfortable four-sharing setup with daily meals & laundry.',
    src: '/images/real/4-sharing.jpg',
  },
]
