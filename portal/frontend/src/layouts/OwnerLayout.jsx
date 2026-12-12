import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  MessageSquareWarning,
  Receipt,
  ShieldCheck,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react'
import DashboardShell from './DashboardShell'
import { usePropertyScope } from '../context/PropertyScopeContext'

const OWNER_NAV = [
  { to: '/owner', label: 'Business Overview', icon: LayoutDashboard, end: true },
  { to: '/owner/properties', label: 'PG Management', icon: Building2 },
  { to: '/owner/managers', label: 'Manager Management', icon: UserCog },
  { to: '/owner/rooms', label: 'Rooms & Beds', icon: BedDouble },
  { to: '/owner/students', label: 'Resident Overview', icon: Users },
  { to: '/owner/revenue', label: 'Revenue Analytics', icon: TrendingUp },
  { to: '/owner/expenses', label: 'Expense Management', icon: Receipt },
  { to: '/owner/pnl', label: 'Profit & Loss', icon: ClipboardList },
  { to: '/owner/occupancy', label: 'Occupancy Analytics', icon: BarChart3 },
  { to: '/owner/payments', label: 'Payment Reports', icon: CreditCard },
  { to: '/owner/complaints', label: 'Complaint Monitoring', icon: MessageSquareWarning },
  { to: '/owner/reports', label: 'Financial Reports', icon: FileSpreadsheet },
  { to: '/owner/permissions', label: 'Permissions', icon: ShieldCheck },
  { to: '/owner/audit-logs', label: 'Audit Logs', icon: Activity },
]

export default function OwnerLayout() {
  const { properties, selectedPropertyId, selectProperty } = usePropertyScope()

  const selector = (
    <div className="flex items-center gap-2">
      <label htmlFor="owner-building-selector" className="text-xs font-medium text-brand-700 hidden sm:inline">
        Building Scope:
      </label>
      <select
        id="owner-building-selector"
        value={selectedPropertyId}
        onChange={(e) => selectProperty(e.target.value)}
        className="input-field py-2 min-w-[190px] bg-brand-50 font-medium text-brand-950"
      >
        <option value="">All Buildings ({properties.length})</option>
        {properties.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  )

  return <DashboardShell roleLabel="Owner Portal" navItems={OWNER_NAV} topbarExtra={selector} />
}
