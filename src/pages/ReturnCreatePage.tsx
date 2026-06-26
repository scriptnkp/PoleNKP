import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, ChevronLeft, Package } from 'lucide-react'
import { listActiveDispatchItems, createReturn } from '@/lib/api-dispatch'
import { listStackOverview, getStackTiers } from '@/lib/api-stacks'
import { notifyTelegram } from '@/lib/gas'
import type { DispatchDetailRow, StackOverviewRow, StackTier } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function ReturnCreatePage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<DispatchDetailRow[]>([])
  const [stacks, setStacks] = useState<StackOverviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [selectedPoleIds, setSelectedPoleIds] = useState<Set<string>>(new Set())
  const [returnToStackId, setReturnToStackId] = useState('')
  const [tiers, setTiers] = useState<StackTier[]>([])
  const [returnToTierId, setReturnToTierId] = useState('')
  const [condition, setCondition] = useState<'good' | 'damaged'>('good')
  const [returnedBy, setReturnedBy] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([listActiveDispatchItems(), listStackOverview()])
      .then(([d, s]) => {
        setItems(d)
        setStacks(s)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!returnToStackId) {
      setTiers([])
      setReturnToTierId('')
      return
    }
    getStackTiers(returnToStackId).then(setTiers)
    setReturnToTierId('')
  }, [returnToStackId])

  function toggleSelect(poleId: string) {
    setSelectedPoleIds((prev) => {
      const next = new Set(prev)
      if (next.has(poleId)) next.delete(poleId)
      else next.add(poleId)
      return next
    })
  }

  const filteredItems = items.filter((i) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      i.pole_no.toLowerCase().includes(q) ||
      i.dispatch_no.toLowerCase().includes(q) ||
      i.responsible_person.toLowerCase().includes(q) ||
      (i.job_name ?? '').toLowerCase().includes(q)
    )
  })

  // group by dispatch
  const grouped = new Map<string, DispatchDetailRow[]>()
  filteredItems.forEach((i) => {
    if (!grouped.has(i.dispatch_id)) grouped.set(i.dispatch_id, [])
    grouped.get(i.dispatch_id)!.push(i)
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedPoleIds.size === 0) {
      toast.error('กรุณาเลือกเสาที่ต้องการคืนอย่างน้อย 1 ต้น')
      return
    }
    if (!returnToStackId || !returnToTierId) {
      toast.error('กรุณาเลือกกองและชั้นปลายทางที่จะคืนเสา')
      return
    }
    setSubmitting(true)
    try {
      await createReturn({
        pole_ids: Array.from(selectedPoleIds),
        return_to_stack_id: returnToStackId,
        return_to_tier_id: returnToTierId,
        condition,
        returned_by: returnedBy || undefined,
        note: note || undefined,
      })

      const poleNumbers = items.filter((i) => selectedPoleIds.has(i.pole_id)).map((i) => i.pole_no)
      const stackNo = stacks.find((s) => s.stack_id === returnToStackId)?.stack_no ?? ''
      await notifyTelegram(
        `↩️ ส่งคืนเสา\nคืนเข้ากอง: ${stackNo}\nสภาพ: ${condition === 'good' ? 'สมบูรณ์' : 'เสียหาย'}\nจำนวน: ${poleNumbers.length} ต้น\nเลขเสา: ${poleNumbers.join(', ')}`
      )

      toast.success('บันทึกการส่งคืนเสาสำเร็จ')
      navigate('/')
    } catch (err: any) {
      toast.error(err.message ?? 'บันทึกไม่สำเร็จ')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-24 md:py-10">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 flex items-center gap-1 text-sm text-muted-foreground hover:text-graphite-900"
      >
        <ChevronLeft className="h-4 w-4" /> ย้อนกลับ
      </button>
      <h1 className="font-display text-2xl font-semibold text-graphite-900">ส่งคืนเสา</h1>
      <p className="mt-1 text-sm text-muted-foreground">เลือกเสาที่เบิกไปแล้วและยังไม่คืน เพื่อนำกลับเข้ากองหมอน</p>

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div>
            <Label>ค้นหาเสาที่เบิกไปแล้ว</Label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาเลขเสา / เลขที่ใบเบิก / ผู้รับผิดชอบ / ชื่องาน"
              className="mt-1.5"
            />
          </div>

          {grouped.size === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-8 text-center text-sm text-muted-foreground">
              ไม่พบเสาที่เบิกไปแล้วและยังไม่คืน
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from(grouped.entries()).map(([dispatchId, rows]) => (
                <div key={dispatchId} className="rounded-xl border border-border bg-card p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-1 border-b border-border pb-2 text-xs">
                    <span className="num font-semibold text-graphite-900">{rows[0].dispatch_no}</span>
                    <span className="text-muted-foreground">
                      {rows[0].responsible_person} {rows[0].job_name ? `· ${rows[0].job_name}` : ''}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rows.map((r) => {
                      const isSelected = selectedPoleIds.has(r.pole_id)
                      return (
                        <button
                          key={r.pole_id}
                          type="button"
                          onClick={() => toggleSelect(r.pole_id)}
                          className={cn(
                            'num flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                            isSelected
                              ? 'border-safety bg-safety/15 text-safety-dark'
                              : 'border-border bg-secondary text-graphite-700 hover:border-safety/40'
                          )}
                        >
                          <Package className="h-3 w-3" /> {r.pole_no}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-4 rounded-xl border border-border bg-card p-4">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-700">
              ปลายทางที่คืน
            </h3>
            <div>
              <Label>คืนเข้ากองเสา</Label>
              <Select value={returnToStackId} onValueChange={setReturnToStackId}>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="เลือกกองปลายทาง" /></SelectTrigger>
                <SelectContent>
                  {stacks.map((s) => (
                    <SelectItem key={s.stack_id} value={s.stack_id}>
                      {s.stack_no} — {s.pole_type_name} ({s.yard_name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {tiers.length > 0 && (
              <div>
                <Label>ชั้นปลายทาง</Label>
                <Select value={returnToTierId} onValueChange={setReturnToTierId}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="เลือกชั้น" /></SelectTrigger>
                  <SelectContent>
                    {tiers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>ชั้น {t.tier_no} (จำนวน {t.columns_count} ช่อง)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>สภาพเสาที่คืน</Label>
              <Select value={condition} onValueChange={(v) => setCondition(v as 'good' | 'damaged')}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="good">สมบูรณ์ (กลับเข้าสต็อก)</SelectItem>
                  <SelectItem value="damaged">เสียหาย</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="returned-by">ผู้รับคืน</Label>
              <Input id="returned-by" value={returnedBy} onChange={(e) => setReturnedBy(e.target.value)} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="return-note">หมายเหตุ</Label>
              <Textarea id="return-note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1.5" rows={2} />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full bg-safety text-graphite-900 hover:bg-safety-dark">
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            บันทึกการส่งคืน และแจ้งเตือน Telegram
          </Button>
        </form>
      )}
    </div>
  )
}
