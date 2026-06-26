import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, MapPin, Navigation, ExternalLink, LocateFixed } from 'lucide-react'
import { listStackOverview } from '@/lib/api-stacks'
import type { StackOverviewRow } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export default function MapPage() {
  const [stacks, setStacks] = useState<StackOverviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<StackOverviewRow | null>(null)
  const [myLocation, setMyLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    listStackOverview()
      .then((data) => {
        setStacks(data)
        const withCoords = data.find((s) => s.lat != null && s.lng != null)
        if (withCoords) setSelected(withCoords)
      })
      .finally(() => setLoading(false))
  }, [])

  const stacksWithCoords = useMemo(() => stacks.filter((s) => s.lat != null && s.lng != null), [stacks])

  // ⚠️ ขอพิกัดปัจจุบันได้เฉพาะตอนผู้ใช้กดปุ่มเอง (user gesture) เท่านั้น
  // Safari/iOS จะบล็อกการขอ geolocation อัตโนมัติตอนโหลดหน้า และต้องใช้ผ่าน HTTPS เท่านั้น
  // (จะไม่ทำงานถ้าเปิดผ่าน HTTP หรือเปิดในบางบราวเซอร์ที่ปิดสิทธิ์ตำแหน่งไว้)
  function handleUseMyLocation() {
    if (!('geolocation' in navigator)) {
      toast.error('อุปกรณ์/เบราว์เซอร์นี้ไม่รองรับการระบุพิกัด')
      return
    }
    if (typeof window !== 'undefined' && window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      toast.error('การระบุพิกัดต้องเปิดเว็บผ่าน HTTPS เท่านั้น (Safari จะบล็อกถ้าเป็น HTTP)')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
        toast.success('ระบุพิกัดปัจจุบันแล้ว')
      },
      (err) => {
        setLocating(false)
        if (err.code === err.PERMISSION_DENIED) {
          toast.error('ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง — โปรดอนุญาตในตั้งค่าเบราว์เซอร์/Safari แล้วลองใหม่')
        } else {
          toast.error('ไม่สามารถระบุพิกัดได้ในขณะนี้')
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const mapSrc = selected?.lat != null && selected?.lng != null
    ? `https://maps.google.com/maps?q=${selected.lat},${selected.lng}&z=16&output=embed`
    : myLocation
      ? `https://maps.google.com/maps?q=${myLocation.lat},${myLocation.lng}&z=15&output=embed`
      : null

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 pb-24 md:py-10">
      <h1 className="font-display text-2xl font-semibold text-graphite-900">แผนที่กองเสา</h1>
      <p className="mt-1 text-sm text-muted-foreground">ดูตำแหน่งกองเสาทั้งหมดที่มีการบันทึกพิกัดไว้</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleUseMyLocation} disabled={locating}>
          {locating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="mr-1.5 h-3.5 w-3.5" />}
          ใช้พิกัดปัจจุบันของฉัน
        </Button>
        <span className="text-[11px] text-muted-foreground">
          ต้องเปิดผ่าน HTTPS และอนุญาตสิทธิ์ตำแหน่งในเบราว์เซอร์ก่อน
        </span>
      </div>

      {loading ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      ) : stacksWithCoords.length === 0 && !myLocation ? (
        <div className="mt-8 rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-10 text-center text-sm text-muted-foreground">
          ยังไม่มีกองเสาที่บันทึกพิกัดไว้ — เพิ่มพิกัดได้ตอนสร้าง/แก้ไขกองเสา
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_320px]">
          {/* แผนที่ */}
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {mapSrc ? (
              <iframe
                key={mapSrc}
                title="แผนที่กองเสา"
                src={mapSrc}
                className="h-[360px] w-full md:h-[480px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
                เลือกกองเสาทางด้านขวาเพื่อแสดงตำแหน่งบนแผนที่
              </div>
            )}
            {selected && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
                <div>
                  <span className="num rounded bg-graphite-900 px-2 py-0.5 text-xs font-semibold text-white">{selected.stack_no}</span>
                  <p className="mt-1 text-sm font-medium text-graphite-900">{selected.pole_type_name} · {selected.yard_name}</p>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-xs font-medium text-safety-dark"
                >
                  นำทาง <Navigation className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* รายการกองเสาที่มีพิกัด */}
          <div className="space-y-2 md:max-h-[480px] md:overflow-y-auto">
            {stacksWithCoords.map((s) => (
              <button
                key={s.stack_id}
                type="button"
                onClick={() => setSelected(s)}
                className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  selected?.stack_id === s.stack_id
                    ? 'border-safety bg-safety/10'
                    : 'border-border bg-card hover:border-safety/40'
                }`}
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-safety-dark" />
                <div className="min-w-0 flex-1">
                  <p className="num text-xs font-semibold text-graphite-900">{s.stack_no}</p>
                  <p className="truncate text-xs text-muted-foreground">{s.pole_type_name} · {s.yard_name}</p>
                </div>
                <Link
                  to={`/stacks/${s.stack_id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 text-muted-foreground hover:text-graphite-900"
                  title="ดูรายละเอียดกอง"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </button>
            ))}
            {stacksWithCoords.length === 0 && (
              <p className="px-1 text-xs text-muted-foreground">ไม่มีกองเสาที่บันทึกพิกัดไว้</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
