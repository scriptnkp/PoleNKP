import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, MapPin, AlertTriangle, Loader2 } from 'lucide-react'
import { getDashboardSummary } from '@/lib/api-dashboard'
import type { DashboardSummaryRow } from '@/lib/types'

export default function DashboardPage() {
  const [rows, setRows] = useState<DashboardSummaryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getDashboardSummary()
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        inStock: acc.inStock + Number(r.in_stock_count),
        dispatched: acc.dispatched + Number(r.dispatched_count),
        damaged: acc.damaged + Number(r.damaged_count),
        stacks: acc.stacks + Number(r.stack_count),
      }),
      { inStock: 0, dispatched: 0, damaged: 0, stacks: 0 }
    )
  }, [rows])

  const byYard = useMemo(() => {
    const map = new Map<string, { yardName: string; rows: DashboardSummaryRow[] }>()
    rows.forEach((r) => {
      if (!map.has(r.yard_id)) map.set(r.yard_id, { yardName: r.yard_name, rows: [] })
      map.get(r.yard_id)!.rows.push(r)
    })
    return Array.from(map.values())
  }, [rows])

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:py-10">
      <h1 className="font-display text-2xl font-semibold text-graphite-900">แดชบอร์ด</h1>
      <p className="mt-1 text-sm text-muted-foreground">ยอดเสาคงเหลือแยกตามสถานที่จัดเก็บและชนิดเสา</p>

      {loading && (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-lg border border-damaged/30 bg-damaged-bg px-4 py-3 text-sm text-damaged">
          โหลดข้อมูลไม่สำเร็จ: {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Summary cards */}
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <SummaryCard label="คงเหลือในสต็อก" value={totals.inStock} colorClass="text-instock" />
            <SummaryCard label="เบิกไปแล้ว" value={totals.dispatched} colorClass="text-dispatched" />
            <SummaryCard label="เสียหาย" value={totals.damaged} colorClass="text-damaged" />
            <SummaryCard label="จำนวนกองทั้งหมด" value={totals.stacks} colorClass="text-graphite-700" />
          </div>

          {rows.length === 0 && (
            <div className="mt-8 rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-10 text-center text-sm text-muted-foreground">
              ยังไม่มีข้อมูลเสาในระบบ —{' '}
              <Link to="/stacks/new" className="font-medium text-safety-dark underline">
                เริ่มเพิ่มกองเสาแรก
              </Link>
            </div>
          )}

          {/* By yard breakdown */}
          <div className="mt-8 space-y-6">
            {byYard.map(({ yardName, rows: yardRows }) => (
              <div key={yardName} className="rounded-xl border border-border bg-card">
                <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                  <MapPin className="h-4 w-4 text-safety-dark" />
                  <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-900">
                    {yardName}
                  </h3>
                </div>
                <div className="divide-y divide-border">
                  {yardRows.map((r) => (
                    <div key={r.pole_type_id} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Boxes className="h-4 w-4 text-graphite-400" />
                        <div>
                          <p className="text-sm font-medium text-graphite-900">{r.pole_type_name}</p>
                          <p className="text-xs text-muted-foreground">{r.stack_count} กอง</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-right">
                        <div>
                          <p className="num text-sm font-semibold text-instock">{r.in_stock_count}</p>
                          <p className="text-[10px] text-muted-foreground">คงเหลือ</p>
                        </div>
                        <div>
                          <p className="num text-sm font-semibold text-dispatched">{r.dispatched_count}</p>
                          <p className="text-[10px] text-muted-foreground">เบิกไปแล้ว</p>
                        </div>
                        {Number(r.damaged_count) > 0 && (
                          <div className="flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5 text-damaged" />
                            <p className="num text-sm font-semibold text-damaged">{r.damaged_count}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function SummaryCard({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className={`num text-2xl font-bold ${colorClass}`}>{value.toLocaleString()}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  )
}
