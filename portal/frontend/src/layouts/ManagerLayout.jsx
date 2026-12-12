import {
  BedDouble,
  CalendarOff,
  CreditCard,
  FileBarChart,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  MessageSquareWarning,
  Receipt,
  UserCheck,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react'
import DashboardShell from './DashboardShell'
import { useAuth } from '../context/AuthContext'
import { usePropertyScope } from '../context/PropertyScopeContext'

export default function ManagerLayout() {
  const { user } = useAuth()
  const { properties, selectedPropertyId, selectProperty } = usePropertyScope()
  const perms = user?.permissions || {}

  const navItems = [
    { to: '/manager', label: 'Overview', icon: LayoutDashboard, end: true },
    perms.can_manage_students !== false && { to: '/manager/students', label: 'Residents', icon: Users },
    perms.can_manage_rooms !== false && { to: '/manager/rooms', label: 'Room Management', icon: BedDouble },
    perms.can_manage_students !== false && { to: '/manager/tenancies', label: 'Check-in / Check-out', icon: KeyRound },
    perms.can_manage_rent !== false && { to: '/manager/rent', label: 'Rent Management', icon: Receipt },
    perms.can_record_payments !== false && { to: '/manager/payments', label: 'Offline Payments', icon: CreditCard },
    perms.can_manage_complaints !== false && { to: '/manager/complaints', label: 'Complaints', icon: MessageSquareWarning },
    perms.can_manage_food !== false && { to: '/manager/food-menu', label: 'Food Management', icon: UtensilsCrossed },
    perms.can_manage_notices !== false && { to: '/manager/notices', label: 'Notices', icon: Megaphone },
    perms.can_manage_visitors !== false && { to: '/manager/visitors', label: 'Visitor Records', icon: UserCheck },
    perms.can_manage_leaves !== false && { to: '/manager/leaves', label: 'Leave Requests', icon: CalendarOff },
    perms.can_manage_maintenance !== false && { to: '/manager/maintenance', label: 'Maintenance', icon: Wrench },
    perms.can_view_reports !== false && { to: '/manager/reports', label: 'Reports', icon: FileBarChart },
  ].filter(Boolean)

  const selector =
    properties.length > 0 ? (
      <select
        value={selectedPropertyId}
        onChange={(e) => selectProperty(e.target.value)}
        className="input-field py-2 min-w-[180px] bg-brand-50 font-medium text-brand-950"
      >
        <option value="">All Assigned Buildings ({properties.length})</option>
        {properties.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    ) : null

  return <DashboardShell roleLabel="Manager / Warden Portal" navItems={navItems} topbarExtra={selector} />
}
