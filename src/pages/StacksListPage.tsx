import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, MapPin, Plus, Search, ChevronDown, Boxes } from 'lucide-react'
import { listStackOverview } from '@/lib/api-stacks'
import { getYardTypeSummary } from '@/lib/api-dashboard'
import type { StackOverviewRow, YardTypeSummaryRow } from '@/lib/types'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function StacksListPage() {
  const [stacks, setStacks] = useState<StackOverviewRow[]>([])
  const [summary, setSummary] = useState<YardTypeSummaryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // เก็บสถานะเปิด/ปิดของแต่ละกองหมอน และแต่ละ (กองหมอน+ชนิดเสา)
  const [openYards, setOpenYards] = useState<Set<string>>(new Set())
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set())

  useEffect(() => {
    Promise.all([listStackOverview(), getYardTypeSummary()])
      .then(([s, sum]) => {
        setStacks(s)
        setSummary(sum)
        // เปิดกองหมอนแรกไว้ให้เห็นตัวอย่างทันที
        if (sum.length > 0) setOpenYards(new Set([sum[0].yard_id]))
      })
      .finally(() => setLoading(false))
  }, [])

  const searchActive = search.trim().length > 0

  // เมื่อค้นหา ให้แสดงผลแบบ flat list ของกองที่ตรงเงื่อนไข (ข้าม grouping เพื่อหาง่าย)
  const searchResults = useMemo(() => {
    if (!searchActive) return []
    const q = search.toLowerCase()
    return stacks.filter((s) => s.stack_no.toLowerCase().includes(q) || s.pole_type_name.toLowerCase().includes(q))
  }, [search, searchActive, stacks])

  // จัดกลุ่ม: yard_id -> { yardName, types: [{ pole_type_id, pole_type_name, summaryRow, stacks }] }
  const grouped = useMemo(() => {
    const yardMap = new Map<string, { yardName: string; types: Map<string, { typeName: string; row: YardTypeSummaryRow; stacks: StackOverviewRow[] }> }>()

    summary.forEach((row) => {
      if (!yardMap.has(row.yard_id)) yardMap.set(row.yard_id, { yardName: row.yard_name, types: new Map() })
      yardMap.get(row.yard_id)!.types.set(row.pole_type_id, { typeName: row.pole_type_name, row, stacks: [] })
    })

    stacks.forEach((s) => {
      const yard = yardMap.get(s.yard_id)
      if (!yard) return
      const type = yard.types.get(s.pole_type_id)
      if (type) type.stacks.push(s)
    })

    return Array.from(yardMap.entries()).map(([yardId, v]) => ({
      yardId,
      yardName: v.yardName,
      types: Array.from(v.types.entries()).map(([typeId, t]) => ({ typeId, ...t })),
    }))
  }, [summary, stacks])

  function toggleYard(yardId: string) {
    setOpenYards((prev) => {
      const next = new Set(prev)
      if (next.has(yardId)) next.delete(yardId)
      else next.add(yardId)
      return next
    })
  }

  function toggleGroup(key: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 pb-24 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-graphite-900">ประวัติกองเสา</h1>
          <p className="mt-1 text-sm text-muted-foreground">จัดกลุ่มตามกองหมอน แล้วแยกตามชนิดเสา</p>
        </div>
        <Button asChild className="hidden bg-safety text-graphite-900 hover:bg-safety-dark md:flex">
          <Link to="/stacks/new">
            <Plus className="mr-1.5 h-4 w-4" /> เพิ่มกองเสา
          </Link>
        </Button>
      </div>

      <div className="relative mt-5">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="ค้นหาเลขกอง หรือชนิดเสา..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      ) : searchActive ? (
        // ----- โหมดค้นหา: แสดงผลแบบ flat -----
        searchResults.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-10 text-center text-sm text-muted-foreground">
            ไม่พบกองเสาที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {searchResults.map((s) => <StackCard key={s.stack_id} stack={s} />)}
          </div>
        )
      ) : grouped.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-10 text-center text-sm text-muted-foreground">
          ยังไม่มีกองเสาในระบบ —{' '}
          <Link to="/stacks/new" className="font-medium text-safety-dark underline">เริ่มเพิ่มกองเสาแรก</Link>
        </div>
      ) : (
        // ----- โหมดปกติ: กองหมอน -> ชนิดเสา -> รายกอง -----
        <div className="mt-5 space-y-3">
          {grouped.map(({ yardId, yardName, types }) => {
            const yardOpen = openYards.has(yardId)
            const yardTotals = types.reduce(
              (acc, t) => ({
                inStock: acc.inStock + Number(t.row.in_stock_count),
                dispatched: acc.dispatched + Number(t.row.dispatched_count),
                stacks: acc.stacks + Number(t.row.stack_count),
              }),
              { inStock: 0, dispatched: 0, stacks: 0 }
            )

            return (
              <div key={yardId} className="overflow-hidden rounded-xl border border-border bg-card">
                <button
                  type="button"
                  onClick={() => toggleYard(yardId)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-4 w-4 text-safety-dark" />
                    <div>
                      <p className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-900">{yardName}</p>
                      <p className="text-xs text-muted-foreground">{yardTotals.stacks} กอง · คงเหลือ {yardTotals.inStock} ต้น</p>
                    </div>
                  </div>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', yardOpen && 'rotate-180')} />
                </button>

                {yardOpen && (
                  <div className="divide-y divide-border border-t border-border">
                    {types.map(({ typeId, typeName, row, stacks: typeStacks }) => {
                      const groupKey = `${yardId}-${typeId}`
                      const groupOpen = openGroups.has(groupKey)
                      return (
                        <div key={typeId}>
                          <button
                            type="button"
                            onClick={() => toggleGroup(groupKey)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 pl-9 text-left hover:bg-secondary/40"
                          >
                            <div className="flex items-center gap-2.5">
                              <Boxes className="h-4 w-4 text-graphite-400" />
                              <div>
                                <p className="text-sm font-medium text-graphite-900">{typeName}</p>
                                <p className="text-[11px] text-muted-foreground">{row.stack_count} กอง</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="num text-sm font-semibold text-instock">{row.in_stock_count}</p>
                                <p className="text-[10px] text-muted-foreground">คงเหลือ</p>
                              </div>
                              <div className="text-right">
                                <p className="num text-sm font-semibold text-dispatched">{row.dispatched_count}</p>
                                <p className="text-[10px] text-muted-foreground">เบิกแล้ว</p>
                              </div>
                              <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', groupOpen && 'rotate-180')} />
                            </div>
                          </button>

                          {groupOpen && (
                            <div className="grid gap-2 bg-secondary/30 px-4 py-3 pl-9 sm:grid-cols-2">
                              {typeStacks.map((s) => <StackCard key={s.stack_id} stack={s} compact />)}
                              {typeStacks.length === 0 && (
                                <p className="text-xs text-muted-foreground">ไม่มีกองในกลุ่มนี้</p>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Link
        to="/stacks/new"
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-safety text-graphite-900 shadow-lg active:scale-95 md:hidden"
      >
        <Plus className="h-6 w-6" />
      </Link>
    </div>
  )
}

function StackCard({ stack: s, compact = false }: { stack: StackOverviewRow; compact?: boolean }) {
  return (
    <Link
      to={`/stacks/${s.stack_id}`}
      className={cn(
        'rounded-lg border border-border bg-card transition-all hover:border-safety/50 hover:shadow-sm',
        compact ? 'p-3' : 'p-4'
      )}
    >
      <div className="flex items-center justify-between">
        <span className="num rounded bg-graphite-900 px-2 py-0.5 text-xs font-semibold text-white">{s.stack_no}</span>
        <span className="text-[11px] text-muted-foreground">{s.tier_count} ชั้น</span>
      </div>
      {!compact && (
        <>
          <p className="mt-2 font-display text-sm font-semibold text-graphite-900">{s.pole_type_name}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" /> {s.yard_name}
          </p>
        </>
      )}
      <div className="mt-2 flex items-center gap-3 text-xs">
        <span className="text-instock">คงเหลือ {s.in_stock_count}</span>
        <span className="text-dispatched">เบิกแล้ว {s.dispatched_count}</span>
        {s.damaged_count > 0 && <span className="text-damaged">เสียหาย {s.damaged_count}</span>}
      </div>
    </Link>
  )
}
