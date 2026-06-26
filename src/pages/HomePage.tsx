import { Link } from 'react-router-dom'
import { PackagePlus, PackageMinus, Undo2, LayoutGrid, Map, ChevronRight } from 'lucide-react'

const QUICK_MENU = [
  {
    to: '/stacks/new',
    title: 'เพิ่มกองเสา',
    desc: 'สร้างกองใหม่ ระบุชนิดเสา สถานที่ และจัดเรียงเลขเสาในตาราง',
    icon: PackagePlus,
    accent: 'bg-instock-bg text-instock',
  },
  {
    to: '/dispatch/new',
    title: 'เบิกจ่ายเสา',
    desc: 'เลือกเสาจากกองที่ต้องการ บันทึกผู้รับผิดชอบและงานที่เบิกไปใช้',
    icon: PackageMinus,
    accent: 'bg-dispatched-bg text-dispatched',
  },
  {
    to: '/returns/new',
    title: 'ส่งคืนเสา',
    desc: 'รับเสาที่เบิกไปแล้วกลับเข้ากองหมอน พร้อมระบุสภาพเสา',
    icon: Undo2,
    accent: 'bg-secondary text-graphite-700',
  },
  {
    to: '/dashboard',
    title: 'แดชบอร์ด',
    desc: 'ดูยอดเสาคงเหลือแยกตามชนิดและสถานที่จัดเก็บ',
    icon: LayoutGrid,
    accent: 'bg-safety/15 text-safety-dark',
  },
  {
    to: '/map',
    title: 'แผนที่กองเสา',
    desc: 'ดูตำแหน่งกองเสาทั้งหมดบนแผนที่ และนำทางไปยังกองที่ต้องการ',
    icon: Map,
    accent: 'bg-graphite-100 text-graphite-700',
  },
]

export default function HomePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <div className="mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-graphite-900 md:text-3xl">
          ระบบจัดการผลิตภัณฑ์คอนกรีต
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">เลือกเมนูด่วนเพื่อเริ่มทำงาน</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {QUICK_MENU.map(({ to, title, desc, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-start gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:border-safety/50 hover:shadow-md active:scale-[0.99]"
          >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${accent}`}>
              <Icon className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-graphite-900">{title}</h2>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
