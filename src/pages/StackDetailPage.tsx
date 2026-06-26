import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Loader2, ChevronLeft, MapPin, Plus, Image as ImageIcon } from 'lucide-react'
import { getStackOverview, getStackTiers, getPoleGrid, addStackTier, upsertPoleInline, deletePole } from '@/lib/api-stacks'
import type { StackOverviewRow, StackTier, PoleGridRow } from '@/lib/types'
import { PoleStackGrid } from '@/components/pole-app/PoleStackGrid'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export default function StackDetailPage() {
  const { stackId } = useParams<{ stackId: string }>()
  const navigate = useNavigate()

  const [stack, setStack] = useState<StackOverviewRow | null>(null)
  const [tiers, setTiers] = useState<StackTier[]>([])
  const [poles, setPoles] = useState<PoleGridRow[]>([])
  const [loading, setLoading] = useState(true)
  const [addingTier, setAddingTier] = useState(false)

  const loadData = useCallback(async () => {
    if (!stackId) return
    const [s, t, p] = await Promise.all([getStackOverview(stackId), getStackTiers(stackId), getPoleGrid(stackId)])
    setStack(s)
    setTiers(t)
    setPoles(p)
  }, [stackId])

  useEffect(() => {
    setLoading(true)
    loadData().finally(() => setLoading(false))
  }, [loadData])

  async function handleAddTier() {
    if (!stackId) return
    setAddingTier(true)
    try {
      await addStackTier(stackId)
      toast.success('เพิ่มชั้นใหม่แล้ว')
      await loadData()
    } catch (err: any) {
      toast.error(err.message ?? 'เพิ่มชั้นไม่สำเร็จ')
    } finally {
      setAddingTier(false)
    }
  }

  async function handleSaveCell(tierId: string, _tierNo: number, columnNo: number, poleNo: string) {
    if (!stackId) return
    try {
      await upsertPoleInline({ stack_id: stackId, tier_id: tierId, column_no: columnNo, pole_no: poleNo })
      await loadData()
    } catch (err: any) {
      toast.error(err.message ?? 'บันทึกเลขเสาไม่สำเร็จ')
      throw err
    }
  }

  async function handleDeleteCell(pole: PoleGridRow) {
    try {
      await deletePole(pole.pole_id)
      toast.success(`ลบเลขเสา ${pole.pole_no} แล้ว`)
      await loadData()
    } catch (err: any) {
      toast.error(err.message ?? 'ลบไม่สำเร็จ')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
      </div>
    )
  }

  if (!stack) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center text-sm text-muted-foreground">
        ไม่พบกองเสานี้
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-24 md:py-10">
      <button
        onClick={() => navigate('/stacks')}
        className="mb-3 flex items-center gap-1 text-sm text-muted-foreground hover:text-graphite-900"
      >
        <ChevronLeft className="h-4 w-4" /> ประวัติกองเสาทั้งหมด
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="num inline-block rounded bg-graphite-900 px-2.5 py-1 text-sm font-semibold text-white">
            {stack.stack_no}
          </span>
          <h1 className="mt-2 font-display text-xl font-semibold text-graphite-900">{stack.pole_type_name}</h1>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" /> {stack.yard_name}
          </p>
        </div>
        {stack.photo_url && (
          <a href={stack.photo_url} target="_blank" rel="noreferrer" className="shrink-0">
            <img src={stack.photo_url} alt="รูปกองเสา" className="h-32 w-48 rounded-lg border border-border object-cover shadow-sm" />
          </a>
        )}
        {!stack.photo_url && (
          <div className="flex h-32 w-48 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground">
            <ImageIcon className="h-8 w-8 opacity-50" />
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <StatBox label="คงเหลือ" value={stack.in_stock_count} colorClass="text-instock" />
        <StatBox label="เบิกไปแล้ว" value={stack.dispatched_count} colorClass="text-dispatched" />
        <StatBox label="เสียหาย" value={stack.damaged_count} colorClass="text-damaged" />
      </div>

      {stack.note && (
        <p className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm text-graphite-700">{stack.note}</p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-700">
          ตารางกองเสา
        </h2>
        <Button size="sm" variant="outline" onClick={handleAddTier} disabled={addingTier}>
          {addingTier ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
          เพิ่มชั้น
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        แตะช่องแล้วพิมพ์เลขเสาได้เลย — กด Enter หรือแตะที่อื่นเพื่อบันทึก — แตะ × มุมขวาบนเพื่อลบ — ชั้น 1 คือฐานล่างสุดของกอง
      </p>

      <div className="mt-3">
        <PoleStackGrid
          tiers={tiers.map((t) => ({ tier_id: t.id, tier_no: t.tier_no, columns_count: t.columns_count }))}
          poles={poles}
          editable
          onSaveCell={handleSaveCell}
          onDeleteCell={handleDeleteCell}
        />
      </div>

      <div className="mt-8">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-700">
          ประวัติเสาในกองนี้ ({poles.length} ต้น)
        </h2>
        <div className="mt-3 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2">เลขเสา</th>
                <th className="px-3 py-2">รหัสพัสดุ</th>
                <th className="px-3 py-2">ตำแหน่ง</th>
                <th className="px-3 py-2">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...poles]
                .sort((a, b) => b.tier_no - a.tier_no || a.column_no - b.column_no)
                .map((p) => (
                  <tr key={p.pole_id}>
                    <td className="num px-3 py-2 font-medium">{p.pole_no}</td>
                    <td className="num px-3 py-2 text-muted-foreground">{p.asset_code}</td>
                    <td className="num px-3 py-2 text-muted-foreground">
                      ช.{p.tier_no} / {String(p.column_no).padStart(2, '0')}
                    </td>
                    <td className="px-3 py-2">
                      <StatusDot status={p.status} />
                    </td>
                  </tr>
                ))}
              {poles.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-muted-foreground">
                    ยังไม่มีเสาในกองนี้ — แตะช่องในตารางด้านบนเพื่อพิมพ์เลขเสาแล้วเริ่มเพิ่ม
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <Button asChild className="flex-1 bg-safety text-graphite-900 hover:bg-safety-dark">
          <Link to={`/dispatch/new?stack=${stack.stack_id}`}>เบิกจ่ายจากกองนี้</Link>
        </Button>
      </div>
    </div>
  )
}

function StatBox({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-center">
      <p className={`num text-xl font-bold ${colorClass}`}>{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}

function StatusDot({ status }: { status: PoleGridRow['status'] }) {
  const map: Record<string, { label: string; cls: string }> = {
    in_stock: { label: 'คงเหลือ', cls: 'text-instock' },
    dispatched: { label: 'เบิกแล้ว', cls: 'text-dispatched' },
    damaged: { label: 'เสียหาย', cls: 'text-damaged' },
    returned: { label: 'คืนแล้ว', cls: 'text-instock' },
  }
  const cfg = map[status] ?? { label: status, cls: 'text-muted-foreground' }
  return <span className={`text-xs font-medium ${cfg.cls}`}>● {cfg.label}</span>
}
