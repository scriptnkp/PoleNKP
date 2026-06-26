import { NavLink } from 'react-router-dom'
import { LayoutGrid, PackagePlus, PackageMinus, Undo2, Home } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', icon: Home },
  { to: '/dashboard', label: 'แดชบอร์ด', icon: LayoutGrid },
  { to: '/stacks/new', label: 'เพิ่มกอง', icon: PackagePlus },
  { to: '/dispatch/new', label: 'เบิกจ่าย', icon: PackageMinus },
  { to: '/returns/new', label: 'ส่งคืน', icon: Undo2 },
]

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-graphite-700 bg-graphite-900 pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="flex items-stretch justify-between">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium tracking-wide transition-colors',
                  isActive ? 'text-safety' : 'text-graphite-400 active:text-graphite-100'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
