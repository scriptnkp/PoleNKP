import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, MapPin, ChevronLeft } from 'lucide-react'
import { listYards, listPoleTypes } from '@/lib/api-master'
import { createStack } from '@/lib/api-stacks'
import { uploadFileToDrive } from '@/lib/gas'
import type { Yard, PoleType } from '@/lib/types'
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

export default function StackCreatePage() {
  const navigate = useNavigate()
  const [yards, setYards] = useState<Yard[]>([])
  const [poleTypes, setPoleTypes] = useState<PoleType[]>([])
  const [loadingMaster, setLoadingMaster] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [yardId, setYardId] = useState('')
  const [poleTypeId, setPoleTypeId] = useState('')
  const [zoneCode, setZoneCode] = useState('00')
  const [columnsPerTier, setColumnsPerTier] = useState(9)
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [note, setNote] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([listYards(), listPoleTypes()])
      .then(([y, t]) => {
        setYards(y)
        setPoleTypes(t)
      })
      .finally(() => setLoadingMaster(false))
  }, [])

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('อุปกรณ์นี้ไม่รองรับการระบุพิกัด')
      return
    }
    if (typeof window !== 'undefined' && window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      toast.error('การระบุพิกัดต้องเปิดเว็บผ่าน HTTPS เท่านั้น (Safari จะบล็อกถ้าเป็น HTTP)')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6))
        setLng(pos.coords.longitude.toFixed(6))
        toast.success('ระบุพิกัดปัจจุบันแล้ว')
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          toast.error('ไม่ได้รับอนุญาตให้เข้าถึงตำแหน่ง — โปรดอนุญาตในตั้งค่าเบราว์เซอร์/Safari แล้วลองใหม่')
        } else {
          toast.error('ไม่สามารถระบุพิกัดได้ในขณะนี้')
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!yardId || !poleTypeId) {
      toast.error('กรุณาเลือกกองหมอนและชนิดเสา')
      return
    }
    setSubmitting(true)
    try {
      let photoUrl: string | null = null
      if (photoFile) {
        photoUrl = await uploadFileToDrive(photoFile, zoneCode)
        if (!photoUrl) toast.warning('อัปโหลดรูปไม่สำเร็จ แต่จะบันทึกกองเสาต่อไป')
      }

      const stack = await createStack({
        yard_id: yardId,
        pole_type_id: poleTypeId,
        zone_code: zoneCode || '00',
        columns_per_tier: columnsPerTier,
        lat: lat ? Number(lat) : null,
        lng: lng ? Number(lng) : null,
        photo_url: photoUrl,
        note: note || null,
      })

      toast.success(`สร้างกองเสา ${stack.stack_no} สำเร็จ`)
      navigate(`/stacks/${stack.id}`)
    } catch (err: any) {
      toast.error(err.message ?? 'สร้างกองเสาไม่สำเร็จ')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-6 md:py-10">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 flex items-center gap-1 text-sm text-muted-foreground hover:text-graphite-900"
      >
        <ChevronLeft className="h-4 w-4" /> ย้อนกลับ
      </button>
      <h1 className="font-display text-2xl font-semibold text-graphite-900">เพิ่มกองเสา</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        สร้างกองใหม่ — เลขกองจะถูกสร้างอัตโนมัติ (กองหมอน-โซน-ชนิดเสา)
      </p>

      {loadingMaster ? (
        <div className="mt-10 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> กำลังโหลดข้อมูล...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>กองหมอน (สถานที่จัดเก็บ)</Label>
              <Select value={yardId} onValueChange={setYardId} required>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="เลือกกองหมอน" /></SelectTrigger>
                <SelectContent>
                  {yards.map((y) => (
                    <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>ชนิดเสา</Label>
              <Select value={poleTypeId} onValueChange={setPoleTypeId} required>
                <SelectTrigger className="mt-1.5"><SelectValue placeholder="เลือกชนิดเสา" /></SelectTrigger>
                <SelectContent>
                  {poleTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="zone">โซน (2 หลัก)</Label>
              <Input
                id="zone"
                value={zoneCode}
                onChange={(e) => setZoneCode(e.target.value.slice(0, 2))}
                placeholder="00"
                className="mt-1.5 num"
                maxLength={2}
              />
            </div>
            <div>
              <Label htmlFor="cols">จำนวนช่องต่อชั้น (ฐานล่าง)</Label>
              <Input
                id="cols"
                type="number"
                min={1}
                value={columnsPerTier}
                onChange={(e) => setColumnsPerTier(Number(e.target.value) || 1)}
                className="mt-1.5 num"
              />
            </div>
          </div>

          <div>
            <Label>พิกัดกองเสา</Label>
            <div className="mt-1.5 grid grid-cols-[1fr_1fr_auto] gap-2">
              <Input placeholder="Latitude" value={lat} onChange={(e) => setLat(e.target.value)} className="num" />
              <Input placeholder="Longitude" value={lng} onChange={(e) => setLng(e.target.value)} className="num" />
              <Button type="button" variant="outline" size="icon" onClick={useCurrentLocation} title="ใช้พิกัดปัจจุบัน">
                <MapPin className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="photo">รูปกองเสา</Label>
            <Input id="photo" type="file" accept="image/*" capture="environment" onChange={handlePhotoChange} className="mt-1.5" />
            {photoPreview && (
              <img src={photoPreview} alt="ตัวอย่างรูปกองเสา" className="mt-2 h-32 w-full rounded-lg border border-border object-cover" />
            )}
          </div>

          <div>
            <Label htmlFor="note">หมายเหตุ</Label>
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1.5" rows={2} />
          </div>

          <Button type="submit" disabled={submitting} className="w-full bg-safety text-graphite-900 hover:bg-safety-dark">
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            สร้างกองเสา
          </Button>
        </form>
      )}
    </div>
  )
}
