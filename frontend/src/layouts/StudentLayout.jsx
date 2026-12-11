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
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/rent', label: 'Rent', icon: Receipt },
  { to: '/student/payments', label: 'Payments', icon: CreditCard },
  { to: '/student/payment-history', label: 'Payment History', icon: History },
  { to: '/student/complaints', label: 'Complaints', icon: MessageSquarePlus },
  { to: '/student/complaint-status', label: 'Complaint Status', icon: ClipboardCheck },
  { to: '/student/food-menu', label: 'Food Menu', icon: UtensilsCrossed },
  { to: '/student/notices', label: 'Notices', icon: Megaphone },
  { to: '/student/leaves', label: 'Leave Requests', icon: CalendarOff },
  { to: '/student/profile', label: 'Profile', icon: UserCircle },
  { to: '/student/documents', label: 'Documents', icon: FileText },
  { to: '/student/emergency-contact', label: 'Emergency Contact', icon: PhoneCall },
]

export default function StudentLayout() {
  return <DashboardShell roleLabel="Student Portal" navItems={STUDENT_NAV} />
}
