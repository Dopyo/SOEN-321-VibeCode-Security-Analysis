import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function MetricTile({
  icon: Icon,
  label,
  value,
  unit,
  detail,
}: {
  icon: LucideIcon
  label: string
  value: string
  unit?: string
  detail?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide uppercase">{label}</span>
      </div>
      <p className="flex items-baseline gap-1">
        <span className="font-mono text-2xl font-medium text-foreground">{value}</span>
        {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
      </p>
      {detail ? <div className="text-sm leading-relaxed text-muted-foreground">{detail}</div> : null}
    </div>
  )
}
