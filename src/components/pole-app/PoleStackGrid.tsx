import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import type { PoleGridRow } from '@/lib/types'

interface PoleStackGridProps {
  tiers: { tier_id: string; tier_no: number; columns_count: number }[]
  poles: PoleGridRow[]
  /** โหมดแก้ไข: พิมพ์เลขเสาตรงในช่องได้เลย (ใช้หน้ารายละเอียดกอง) */
  editable?: boolean
  onSaveCell?: (tierId: string, tierNo: number, columnNo: number, poleNo: string, existingPole: PoleGridRow | null) => Promise<void> | void
  onDeleteCell?: (pole: PoleGridRow) => Promise<void> | void
  /** โหมดเลือก: แตะช่องที่มีเสาคงเหลือเพื่อเลือก/ยกเลิก (ใช้หน้าเบิกจ่าย) */
  selectable?: boolean
  selectedPoleIds?: Set<string>
  onToggleSelect?: (pole: PoleGridRow) => void
}

/**
 * แสดงกองเสาเป็นตารางจำลองกองจริง — ชั้น 1 (tier_no=1) อยู่แถวล่างสุด
 * เรียงชั้นสูงขึ้นไปด้านบน เหมือนการมองกองเสาจริงจากด้านหน้า
 */
export function PoleStackGrid({
  tiers,
  poles,
  editable = false,
  onSaveCell,
  onDeleteCell,
  selectable = false,
  selectedPoleIds,
  onToggleSelect,
}: PoleStackGridProps) {
  const sortedTiers = [...tiers].sort((a, b) => b.tier_no - a.tier_no) // มากไปน้อย = บนลงล่างของจอ
  const poleMap = new Map<string, PoleGridRow>()
  poles.forEach((p) => poleMap.set(`${p.tier_id}-${p.column_no}`, p))

  if (sortedTiers.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-10 text-center text-sm text-muted-foreground">
        ยังไม่มีชั้นในกองนี้ — กดปุ่ม "เพิ่มชั้น" เพื่อเริ่มสร้างตาราง
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-graphite-50 p-3">
      <div className="inline-flex min-w-full flex-col gap-1.5">
        {sortedTiers.map((tier) => (
          <div key={tier.tier_id} className="flex items-center gap-1.5">
            <div className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-graphite-400">
              ช.{tier.tier_no}
            </div>
            <div className="flex gap-1.5">
              {Array.from({ length: tier.columns_count }, (_, i) => i + 1).map((col) => {
                const pole = poleMap.get(`${tier.tier_id}-${col}`) ?? null
                return (
                  <PoleCell
                    key={col}
                    tierId={tier.tier_id}
                    tierNo={tier.tier_no}
                    columnNo={col}
                    pole={pole}
                    editable={editable}
                    onSaveCell={onSaveCell}
                    onDeleteCell={onDeleteCell}
                    selectable={selectable}
                    isSelected={pole ? !!selectedPoleIds?.has(pole.pole_id) : false}
                    onToggleSelect={onToggleSelect}
                  />
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface PoleCellProps {
  tierId: string
  tierNo: number
  columnNo: number
  pole: PoleGridRow | null
  editable: boolean
  onSaveCell?: PoleStackGridProps['onSaveCell']
  onDeleteCell?: PoleStackGridProps['onDeleteCell']
  selectable: boolean
  isSelected: boolean
  onToggleSelect?: (pole: PoleGridRow) => void
}

function PoleCell({ tierId, tierNo, columnNo, pole, editable, onSaveCell, onDeleteCell, selectable, isSelected, onToggleSelect }: PoleCellProps) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(pole?.pole_no ?? '')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setValue(pole?.pole_no ?? '')
  }, [pole?.pole_no])

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  const filled = !!pole
  const isAvailable = pole?.status === 'in_stock'

  async function commit() {
    const trimmed = value.trim()
    setEditing(false)
    if (trimmed === (pole?.pole_no ?? '')) return // ไม่มีการเปลี่ยนแปลง
    if (!trimmed) {
      setValue(pole?.pole_no ?? '')
      return
    }
    if (!onSaveCell) return
    setSaving(true)
    try {
      await onSaveCell(tierId, tierNo, columnNo, trimmed, pole)
    } finally {
      setSaving(false)
    }
  }

  if (editable) {
    return (
      <div
        className={cn(
          'group relative flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-sm border text-[10px] font-mono font-semibold leading-tight transition-all',
          !filled && 'border-dashed border-graphite-100 bg-white',
          filled && pole!.status === 'in_stock' && 'border-instock/30 bg-instock-bg text-instock',
          filled && pole!.status === 'dispatched' && 'border-dispatched/30 bg-dispatched-bg text-dispatched',
          filled && pole!.status === 'damaged' && 'border-damaged/30 bg-damaged-bg text-damaged',
          saving && 'opacity-50'
        )}
      >
        {editing ? (
          <input
            ref={inputRef}
            value={value}
            disabled={saving}
            onChange={(e) => setValue(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit()
              if (e.key === 'Escape') {
                setValue(pole?.pole_no ?? '')
                setEditing(false)
              }
            }}
            className="w-full bg-transparent text-center text-[11px] font-mono font-semibold outline-none"
            placeholder="เลข"
            inputMode="text"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={saving}
            title={pole ? `เลขเสา ${pole.pole_no} (รหัสพัสดุ ${pole.asset_code}) — แตะเพื่อแก้ไข` : `แตะเพื่อกรอกเลขเสา ชั้น ${tierNo} ช่อง ${String(columnNo).padStart(2, '0')}`}
            className="flex h-full w-full items-center justify-center"
          >
            {pole ? pole.pole_no : <span className="text-graphite-100">{String(columnNo).padStart(2, '0')}</span>}
          </button>
        )}
        {filled && pole!.status === 'in_stock' && onDeleteCell && !editing && (
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation()
              if (!confirm(`ลบเลขเสา ${pole!.pole_no} ออกจากช่องนี้?`)) return
              setSaving(true)
              try {
                await onDeleteCell(pole!)
              } finally {
                setSaving(false)
              }
            }}
            title="ลบเลขเสานี้"
            className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-graphite-700 text-[9px] font-bold text-white opacity-70 active:opacity-100"
          >
            ×
          </button>
        )}
      </div>
    )
  }

  // โหมดเลือก (เบิกจ่าย) หรือโหมดแสดงผลอย่างเดียว
  return (
    <button
      type="button"
      disabled={!(selectable && isAvailable)}
      onClick={() => {
        if (selectable && pole && isAvailable && onToggleSelect) onToggleSelect(pole)
      }}
      title={pole ? `${pole.pole_no} (${pole.asset_code})` : `ช่องว่าง ชั้น ${tierNo} #${columnNo}`}
      className={cn(
        'flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-sm border text-[10px] font-mono font-semibold leading-tight transition-all',
        !filled && 'border-dashed border-graphite-100 bg-white text-graphite-100',
        filled && pole!.status === 'in_stock' && 'border-instock/30 bg-instock-bg text-instock',
        filled && pole!.status === 'dispatched' && 'border-dispatched/30 bg-dispatched-bg text-dispatched',
        filled && pole!.status === 'damaged' && 'border-damaged/30 bg-damaged-bg text-damaged',
        isSelected && 'ring-2 ring-safety ring-offset-1 ring-offset-graphite-50',
        selectable && isAvailable && 'cursor-pointer hover:brightness-95',
        !(selectable && isAvailable) && 'cursor-default'
      )}
    >
      <span className="max-w-full truncate px-0.5">{pole ? pole.pole_no : String(columnNo).padStart(2, '0')}</span>
    </button>
  )
}
