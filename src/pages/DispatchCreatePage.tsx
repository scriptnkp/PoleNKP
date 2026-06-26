import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Package } from 'lucide-react'
import { listStackOverview, getStackTiers, getPoleGrid } from '@/lib/api-stacks'
import { createDispatch } from '@/lib/api-dispatch'
import { listYards, listPoleTypes } from '@/lib/api-master'
import { notifyTelegram, formatDispatchMessage } from '@/lib/gas'
import type { StackOverviewRow, StackTier, PoleGridRow, Yard, PoleType } from '@/lib/types'
import { PoleStackGrid } from '@/components/pole-app/PoleStackGrid'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export default function DispatchCreatePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedStack = searchParams.get('stack')

  const [stacks, setStacks] = useState<StackOverviewRow[]>([])
  const [yards, setYards] = useState<Yard[]>([])
  const [poleTypes, setPoleTypes] = useState<PoleType[]>([])
  const [loading, setLoading] = useState(true)

  const [stackId, setStackId] = useState(preselectedStack ?? '')
  const [tiers, setTiers] = useState<StackTier[]>([])
  const [poles, setPoles] = useState<PoleGridRow[]>([])
  const [loadingGrid, setLoadingGrid] = useState(false)
  const [selectedPoleIds, setSelectedPoleIds] = useState<Set<string>>(new Set())

  const [responsiblePerson, setResponsiblePerson] = useState('')
  const [teamName, setTeamName] = useState('')
  const [networkName, setNetworkName] = useState('')
  const [wbs, setWbs] = useState('')
  const [jobName, setJobName] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([listStackOverview(), listYards(), listPoleTypes()])
      .then(([s, y, t]) => {
        setStacks(s)
        setYards(y)
        setPoleTypes(t)
      })
      .finally(() => setLoading(false))
  }, [])

  const loadGrid = useCallback(async (sId: string) => {
    if (!sId) {
      setTiers([])
      setPoles([])
      return
    }
    setLoadingGrid(true)
    try {
      const [t, p] = await Promise.all([getStackTiers(sId), getPoleGrid(sId)])
      setTiers(t)
      setPoles(p)
    } finally {
      setLoadingGrid(false)
    }
  }, [])

  useEffect(() => {
    loadGrid(stackId)
    setSelectedPoleIds(new Set())
  }, [stackId, loadGrid])

  function toggleSelect(pole: PoleGridRow) {
    setSelectedPoleIds((prev) => {
      const next = new Set(prev)
      if (next.has(pole.pole_id)) next.delete(pole.pole_id)
      else next.add(pole.pole_id)
      return next
    })
  }

  const selectedPoles = poles.filter((p) => selectedPoleIds.has(p.pole_id))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!responsiblePerson.trim()) {
      toast.error('กรุณาระบุผู้รับผิดชอบ')
      return
    }
    if (selectedPoleIds.size === 0) {
      toast.error('กรุณาเลือกเสาที่ต้องการเบิกอย่างน้อย 1 ต้น')
      return
    }
    setSubmitting(true)
    try {
      const dispatch = await createDispatch({
        responsible_person: responsiblePerson,
        team_name: teamName || undefined,
        network_name: networkName || undefined,
        wbs: wbs || undefined,
        job_name: jobName || undefined,
        note: note || undefined,
        pole_ids: Array.from(selectedPoleIds),
      })

      const message = formatDispatchMessage({
        dispatchNo: dispatch.dispatch_no,
        responsiblePerson,
        teamName,
        networkName,
        wbs,
        jobName,
        poleNumbers: selectedPoles.map((p) => p.pole_no),
      })
      await notifyTelegram(message)

      toast.success(`บันทึกใบเบิกจ่าย ${dispatch.dispatch_no} สำเร็จ`)
      navigate('/')
    } catch (err: any) {
      toast.error(err.message ?? 'บันทึกไม่สำเร็จ')
    } finally {
      setSubmitting(false)
    }
  }

  function yardName(yardId: string) {
    return yards.find((y) => y.id === yardId)?.name ?? ''
  }
  function typeName(typeId: string) {
    return poleTypes.find((t) => t.id === typeId)?.name ?? ''
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-24 md:py-10">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 flex items-center gap-1 text-sm text-muted-foreground hover:text-graphite-900"
      >
        <ChevronLeft className="h-4 w-4" /> ย้อนกลับ
      </button>
      <h1 className="font-display text-2xl font-semibold text-graphite-900">เบิกจ่ายเสา</h1>
      <p className="mt-1 text-sm text-muted-foreground">เลือกกอง เลือกเสา แล้วระบุข้อมูลผู้เบิก</p>

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div>
            <Label>เลือกกองเสา</Label>
            <Select value={stackId} onValueChange={setStackId}>
              <SelectTrigger className="mt-1.5"><SelectValue placeholder="เลือกกองเสาที่จะเบิก" /></SelectTrigger>
              <SelectContent>
                {stacks.map((s) => (
                  <SelectItem key={s.stack_id} value={s.stack_id}>
                    {s.stack_no} — {typeName(s.pole_type_id)} ({yardName(s.yard_id)}) · คงเหลือ {s.in_stock_count}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {stackId && (
            <div>
              <div className="flex items-center justify-between">
                <Label>เลือกเลขเสาที่ต้องการเบิก</Label>
                {selectedPoleIds.size > 0 && (
                  <span className="num text-xs font-semibold text-safety-dark">
                    เลือกแล้ว {selectedPoleIds.size} ต้น
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">แตะช่องสีเขียว (คงเหลือในสต็อก) เพื่อเลือก/ยกเลิก — เลือกได้มากกว่า 1 ช่อง</p>
              {loadingGrid ? (
                <div className="mt-3 flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดตาราง...
                </div>
              ) : (
                <div className="mt-3">
                  <PoleStackGrid
                    tiers={tiers.map((t) => ({ tier_id: t.id, tier_no: t.tier_no, columns_count: t.columns_count }))}
                    poles={poles}
                    selectable
                    selectedPoleIds={selectedPoleIds}
                    onToggleSelect={toggleSelect}
                  />
                </div>
              )}

              {selectedPoles.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedPoles.map((p) => (
                    <span key={p.pole_id} className="num inline-flex items-center gap-1 rounded-full bg-safety/15 px-2.5 py-1 text-xs font-medium text-safety-dark">
                      <Package className="h-3 w-3" /> {p.pole_no}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-4 rounded-xl border border-border bg-card p-4">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite-700">
              ข้อมูลการเบิกจ่าย
            </h3>
            <div>
              <Label htmlFor="responsible">ผู้รับผิดชอบ *</Label>
              <Input id="responsible" value={responsiblePerson} onChange={(e) => setResponsiblePerson(e.target.value)} className="mt-1.5" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="team">ทีมงาน</Label>
                <Input id="team" value={teamName} onChange={(e) => setTeamName(e.target.value)} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="network">โครงข่าย</Label>
                <Input id="network" value={networkName} onChange={(e) => setNetworkName(e.target.value)} className="mt-1.5" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wbs">WBS</Label>
                <Input id="wbs" value={wbs} onChange={(e) => setWbs(e.target.value)} className="mt-1.5 num" />
              </div>
              <div>
                <Label htmlFor="job">ชื่องาน</Label>
                <Input id="job" value={jobName} onChange={(e) => setJobName(e.target.value)} className="mt-1.5" />
              </div>
            </div>
            <div>
              <Label htmlFor="note">หมายเหตุ</Label>
              <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1.5" rows={2} />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full bg-safety text-graphite-900 hover:bg-safety-dark">
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            บันทึกการเบิกจ่าย และแจ้งเตือน Telegram
          </Button>
        </form>
      )}
    </div>
  )
}
