import { useState } from 'react'
import { Clock3, Flame, DollarSign, Check, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { Suggestion } from '../data/mock'
import { effortStyle, dishIcon, dishPhoto, photoOverride } from '../lib/theme'

export function ForecastBadge({ effort }: { effort: Suggestion['effort'] }) {
  const { icon: Icon, label } = effortStyle[effort]
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-white shadow-sm"
      style={{ background: effortStyle[effort].gradient }}
    >
      <Icon size={12} strokeWidth={2.5} />
      {label}
    </span>
  )
}

function DishPhoto({ s, compact }: { s: Suggestion; compact?: boolean }) {
  const [failed, setFailed] = useState(false)
  const Dish = dishIcon[s.dishIcon]

  if (failed) {
    return (
      <div
        className="flex items-center justify-center"
        style={{ background: effortStyle[s.effort].gradient }}
      >
        <Dish className="text-white/90" size={compact ? 30 : 42} strokeWidth={1.5} />
      </div>
    )
  }

  return (
    <img
      src={photoOverride[s.id] ?? dishPhoto[s.dishIcon]}
      alt={s.title}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  )
}

export function SuggestionCard({ s, big, reason, onAccept, onDismiss, onViewDetail }: {
  s: Suggestion
  big?: boolean
  reason?: string
  onAccept?: () => void
  onDismiss?: () => void
  onViewDetail?: () => void
}) {
  return (
    <Card className={`shrink-0 overflow-hidden rounded-3xl border-0 p-0 shadow-md ${big ? 'w-full' : 'w-[78%] snap-start'}`}>
      <div
        className={`relative ${big ? 'h-40' : 'h-28'} ${onViewDetail ? 'cursor-pointer' : ''}`}
        onClick={onViewDetail}
        role={onViewDetail ? 'button' : undefined}
      >
        <DishPhoto s={s} compact={!big} />
        <div className="absolute right-2.5 top-2.5">
          <ForecastBadge effort={s.effort} />
        </div>
        <div className="absolute left-2.5 top-2.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          {s.cuisine}
        </div>
      </div>
      <div className={big ? 'p-4' : 'p-3'}>
        <p
          className={`font-semibold leading-tight tracking-tight text-foreground ${big ? 'text-xl' : 'text-sm'} ${onViewDetail ? 'cursor-pointer' : ''}`}
          onClick={onViewDetail}
        >
          {s.title}
        </p>
        <div className={`mt-1.5 flex flex-wrap items-center gap-3 text-muted-foreground ${big ? 'text-sm' : 'text-xs'}`}>
          <span className="inline-flex items-center gap-1"><Clock3 size={big ? 14 : 12} />{s.minutes} min</span>
          <span className="inline-flex items-center gap-1"><Flame size={big ? 14 : 12} />{s.calories} cal</span>
          <span className="inline-flex items-center gap-1"><DollarSign size={big ? 14 : 12} />~${s.costEstimate.toFixed(2)}</span>
        </div>
        <p className={`mt-2 text-muted-foreground ${big ? 'text-[13px]' : 'text-xs line-clamp-1'}`}>
          {s.ingredients.join(' · ')}
        </p>
        {big && (onAccept || onDismiss) && (
          <>
            {reason && <p className="mt-3 text-[13px] leading-snug text-foreground/80">{reason}</p>}
            <div className="mt-4 flex gap-2">
              <Button onClick={onAccept} className="h-11 flex-1 rounded-xl">
                <Check size={16} /> Cook this
              </Button>
              {onDismiss && (
                <Button onClick={onDismiss} variant="outline" className="h-11 rounded-xl">
                  <X size={16} /> Skip
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  )
}
