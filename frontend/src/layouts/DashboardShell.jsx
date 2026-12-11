import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Building2, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function DashboardShell({ roleLabel, navItems, topbarExtra }) {
  const { user, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-white/15 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-400 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-base font-semibold text-white leading-tight">MyStayPG</p>
            <p className="text-xs text-brand-100 font-medium">{roleLabel}</p>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-brand-100 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-400 text-white shadow-md shadow-black/10'
                    : 'text-brand-100 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {Icon && <Icon className="w-4 h-4 shrink-0" />}
              <span className="truncate">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="p-4 border-t border-white/15 space-y-3">
        <div className="rounded-2xl bg-brand-700 border border-white/10 px-3.5 py-2.5">
          <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
          <p className="text-xs text-brand-100 truncate">{user?.email}</p>
        </div>
        <button
          onClick={logout}
          className="w-full btn-secondary flex items-center justify-center gap-2 text-sm"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-brand-100 to-brand-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-brand-950 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-brand-950/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 w-64 bg-brand-950 h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-[#F5EBFA]/90 backdrop-blur-xl border-b border-brand-100 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-brand-100 text-brand-950 hover:bg-brand-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs text-brand-700 font-medium">{roleLabel}</p>
              <h1 className="text-base sm:text-lg font-semibold text-brand-950">
                Welcome back, {user?.name?.split(' ')[0] || 'User'}
              </h1>
            </div>
          </div>

          {topbarExtra && <div className="flex items-center gap-3">{topbarExtra}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
