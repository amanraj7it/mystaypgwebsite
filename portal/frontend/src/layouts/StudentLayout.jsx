import {
  ClipboardCheck,
  CreditCard,
  FileText,
  History,
  LayoutDashboard,
  Megaphone,
  MessageSquarePlus,
  PhoneCall,
  Receipt,
  UserCircle,
  UtensilsCrossed,
  CalendarOff,
} from 'lucide-react'
import DashboardShell from './DashboardShell'

const STUDENT_NAV = [
  { to: '/resident', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/resident/rent', label: 'Rent', icon: Receipt },
  { to: '/resident/payments', label: 'Payments', icon: CreditCard },
  { to: '/resident/payment-history', label: 'Payment History', icon: History },
  { to: '/resident/complaints', label: 'Complaints', icon: MessageSquarePlus },
  { to: '/resident/complaint-status', label: 'Complaint Status', icon: ClipboardCheck },
  { to: '/resident/food-menu', label: 'Food Menu', icon: UtensilsCrossed },
  { to: '/resident/notices', label: 'Notices', icon: Megaphone },
  { to: '/resident/leaves', label: 'Leave Requests', icon: CalendarOff },
  { to: '/resident/profile', label: 'Profile', icon: UserCircle },
  { to: '/resident/documents', label: 'Documents', icon: FileText },
  { to: '/resident/emergency-contact', label: 'Emergency Contact', icon: PhoneCall },
]

export default function StudentLayout() {
  return <DashboardShell roleLabel="Resident Portal" navItems={STUDENT_NAV} />
}
