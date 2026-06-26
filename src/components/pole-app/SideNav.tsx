import { NavLink } from 'react-router-dom'
import { LayoutGrid, PackagePlus, PackageMinus, Undo2, Home, Boxes, Map } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', icon: Home },
  { to: '/dashboard', label: 'แดชบอร์ด', icon: LayoutGrid },
  { to: '/map', label: 'แผนที่กองเสา', icon: Map },
  { to: '/stacks', label: 'กองเสาทั้งหมด', icon: Boxes },
  { to: '/stacks/new', label: 'เพิ่มกองเสา', icon: PackagePlus },
  { to: '/dispatch/new', label: 'เบิกจ่ายเสา', icon: PackageMinus },
  { to: '/returns/new', label: 'ส่งคืนเสา', icon: Undo2 },
]

export function SideNav() {
  return (
    <aside className="hidden w-64 flex-col border-r border-graphite-700 bg-graphite-900 md:flex">
      <div className="flex items-center gap-2.5 border-b border-graphite-700 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded bg-safety">
          <Boxes className="h-5 w-5 text-graphite-900" strokeWidth={2.2} />
        </div>
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-wider text-white">POLE STOCK</p>
          <p className="text-[11px] text-graphite-400">ระบบจัดการเสาคอนกรีต</p>
        </div>
      </div>
      <ul className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/' || to === '/stacks'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-safety/10 text-safety'
                    : 'text-graphite-400 hover:bg-graphite-800 hover:text-graphite-100'
                )
              }
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  )
}
