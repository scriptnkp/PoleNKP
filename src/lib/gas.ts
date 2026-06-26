// เรียก Google Apps Script Web App เพื่อ
//  1) แจ้งเตือน Telegram
//  2) อัปโหลดไฟล์/รูปภาพไปเก็บที่ Google Drive
//
// ตั้งค่า URL ของ Apps Script Web App ใน .env -> VITE_GAS_WEBHOOK_URL
// ดูวิธี deploy Apps Script ได้ใน /google-apps-script/README.md

const GAS_URL = import.meta.env.VITE_GAS_WEBHOOK_URL as string | undefined

interface NotifyTelegramPayload {
  action: 'notifyTelegram'
  message: string
}

interface UploadFilePayload {
  action: 'uploadFile'
  fileName: string
  mimeType: string
  base64Data: string // ไม่รวม prefix "data:...;base64,"
  folderHint?: string // เช่น stack_no เพื่อช่วยจัดโฟลเดอร์ใน Drive
}

type GasPayload = NotifyTelegramPayload | UploadFilePayload

async function callGas<T = any>(payload: GasPayload): Promise<T> {
  if (!GAS_URL) {
    console.warn('[GAS] ไม่ได้ตั้งค่า VITE_GAS_WEBHOOK_URL — ข้ามการเรียก', payload.action)
    throw new Error('VITE_GAS_WEBHOOK_URL ยังไม่ได้ตั้งค่า')
  }

  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // ใช้ text/plain เลี่ยง CORS preflight กับ Apps Script
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    throw new Error(`เรียก Google Apps Script ไม่สำเร็จ (HTTP ${res.status})`)
  }

  const data = await res.json()
  if (data?.ok === false) {
    throw new Error(data?.error || 'Google Apps Script รายงานข้อผิดพลาด')
  }
  return data
}

/** ส่งข้อความแจ้งเตือนไปยัง Telegram chat/กลุ่มที่ตั้งค่าไว้ใน Apps Script */
export async function notifyTelegram(message: string) {
  try {
    return await callGas({ action: 'notifyTelegram', message })
  } catch (err) {
    console.error('[Telegram] ส่งแจ้งเตือนไม่สำเร็จ:', err)
    // ไม่ throw ต่อ เพราะการแจ้งเตือนพลาดไม่ควรบล็อกการบันทึกข้อมูลหลัก
    return null
  }
}

/** อัปโหลดไฟล์ (เช่น รูปกองเสา) ไปยัง Google Drive ผ่าน Apps Script แล้วคืน URL ของไฟล์ */
export async function uploadFileToDrive(file: File, folderHint?: string): Promise<string | null> {
  try {
    const base64Data = await fileToBase64(file)
    const data = await callGas<{ ok: true; url: string }>({
      action: 'uploadFile',
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      base64Data,
      folderHint,
    })
    return data.url
  } catch (err) {
    console.error('[Drive] อัปโหลดไฟล์ไม่สำเร็จ:', err)
    return null
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      const base64 = result.split(',')[1] ?? ''
      resolve(base64)
    }
    reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'))
    reader.readAsDataURL(file)
  })
}

/** จัดรูปแบบข้อความแจ้งเตือนตอนเบิกจ่ายเสา */
export function formatDispatchMessage(params: {
  dispatchNo: string
  responsiblePerson: string
  teamName?: string | null
  networkName?: string | null
  wbs?: string | null
  jobName?: string | null
  poleNumbers: string[]
}) {
  const { dispatchNo, responsiblePerson, teamName, networkName, wbs, jobName, poleNumbers } = params
  const lines = [
    `📦 เบิกจ่ายเสา — ${dispatchNo}`,
    `ผู้รับผิดชอบ: ${responsiblePerson}`,
    teamName ? `ทีมงาน: ${teamName}` : null,
    networkName ? `โครงข่าย: ${networkName}` : null,
    wbs ? `WBS: ${wbs}` : null,
    jobName ? `ชื่องาน: ${jobName}` : null,
    `จำนวนเสา: ${poleNumbers.length} ต้น`,
    `เลขเสา: ${poleNumbers.join(', ')}`,
  ].filter(Boolean)
  return lines.join('\n')
}
