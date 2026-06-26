import { cn } from '@/lib/utils'
import type { PoleStatus } from '@/lib/types'

const STATUS_CONFIG: Record<PoleStatus, { label: string; className: string }> = {
  in_stock: { label: 'ในสต็อก', className: 'bg-instock-bg text-instock' },
  dispatched: { label: 'เบิกไปแล้ว', className: 'bg-dispatched-bg text-dispatched' },
  returned: { label: 'คืนแล้ว', className: 'bg-instock-bg text-instock' },
  damaged: { label: 'เสียหาย', className: 'bg-damaged-bg text-damaged' },
}

export function StatusBadge({ status, className }: { status: PoleStatus; className?: string }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        cfg.className,
        className
      )}
    >
      {cfg.label}
    </span>
  )
}
