import { useState } from 'react'
import { CalendarClock, HeartPulse } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { SuggestionCard } from './SuggestionCard'
import { calendarStatus, healthStatus, pickTonightSuggestions, reasonFor, type Suggestion } from '../data/mock'
import { useGoals } from '../lib/goals'

export function TonightScreen({ plan, onAccept, onViewDetail }: {
  plan: Suggestion | null
  onAccept: (s: Suggestion) => void
  onViewDetail: (s: Suggestion) => void
}) {
  const [skipped, setSkipped] = useState(false)
  const { goals } = useGoals()
  const { main, alternates } = pickTonightSuggestions(goals.diet)

  return (
    <div className="space-y-5 px-4 pb-6 pt-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Forkcast · Sat, Jun 28</p>
        <h1 className="mt-0.5 text-[28px] font-semibold tracking-tight text-foreground">Tonight's forecast</h1>
      </div>

      <div className="flex items-center gap-3 rounded-2xl bg-secondary px-4 py-3">
        <CalendarClock size={18} className="shrink-0 text-primary" />
        <div className="text-sm">
          <p className="font-medium text-foreground">{calendarStatus.freeFromLabel}</p>
          <p className="text-xs text-muted-foreground">{calendarStatus.nextEventLabel}</p>
        </div>
      </div>

      <Card className="flex items-center gap-3 rounded-2xl border-0 px-4 py-3 shadow-sm">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-sm font-bold text-rose-600 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:ring-rose-900">
          {healthStatus.recoveryPercent}%
        </div>
        <div className="text-sm">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <HeartPulse size={14} className="text-rose-500 dark:text-rose-400" /> Recovery {healthStatus.recoveryPercent}% · {healthStatus.sleepHours}h sleep
          </p>
          <p className="text-xs text-muted-foreground">{healthStatus.note} · {healthStatus.source}</p>
        </div>
      </Card>

      {!plan && !skipped && (
        <SuggestionCard
          s={main}
          big
          reason={reasonFor(main, goals.diet)}
          onAccept={() => onAccept(main)}
          onDismiss={() => setSkipped(true)}
          onViewDetail={() => onViewDetail(main)}
        />
      )}

      {plan && (
        <Card className="rounded-3xl border-0 bg-secondary p-5 text-center shadow-none">
          <p className="font-semibold text-foreground">"{plan.title}" is tonight's plan</p>
          <p className="mt-1 text-sm text-muted-foreground">Shopping list updated for what you don't already have.</p>
        </Card>
      )}

      <div>
        <p className="mb-2 text-[13px] font-medium text-muted-foreground">
          {plan ? 'Change your mind? Try one of these' : skipped ? 'Okay, try one of these instead' : 'Or tonight could also be'}
        </p>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {alternates.map((s) => (
            <SuggestionCard key={s.id} s={s} onAccept={() => onAccept(s)} onViewDetail={() => onViewDetail(s)} />
          ))}
        </div>
      </div>
    </div>
  )
}
