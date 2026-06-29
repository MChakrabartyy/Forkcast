import { useState } from 'react'
import { CalendarClock, Wallet, Check, ForkKnife, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useGoals, goalLabel, dietLabel, type Goal, type Diet } from '../lib/goals'

const intro = [
  {
    icon: ForkKnife,
    title: 'Forkcast',
    body: "Dinner, decided. We look at your calendar, pantry, health, and budget — and just tell you what to make tonight.",
  },
  {
    icon: CalendarClock,
    title: 'Connect your data',
    body: 'Calendar, WHOOP, and Apple Health connect once and quietly inform every suggestion — no daily logging required.',
  },
  {
    icon: Wallet,
    title: "Set a weekly budget",
    body: "Tell us roughly what you'd like to spend. Pricing stays approximate on purpose — directionally useful, never penny-accurate.",
  },
]

const goalOptions: Goal[] = ['lose', 'gain', 'muscle', 'maintain']
const dietOptions: Diet[] = ['none', 'vegetarian', 'vegan', 'keto']

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const { goals, setGoal, setDiet } = useGoals()
  const totalSteps = intro.length + 1
  const isGoalsStep = step === intro.length
  const isLast = step === totalSteps - 1

  return (
    <div className="mx-auto flex h-[100svh] max-w-md flex-col bg-background px-6 pb-8" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {!isGoalsStep && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-accent text-primary">
            {(() => { const Icon = intro[step].icon; return <Icon size={36} strokeWidth={1.5} /> })()}
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">{intro[step].title}</h1>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{intro[step].body}</p>
        </div>
      )}

      {isGoalsStep && (
        <div className="flex flex-1 flex-col justify-center">
          <div className="mb-2 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-primary">
              <Target size={30} strokeWidth={1.5} />
            </div>
          </div>
          <h1 className="mt-4 text-center text-2xl font-semibold tracking-tight text-foreground">What's your goal?</h1>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {goalOptions.map((g) => (
              <Badge
                key={g}
                variant={goals.goal === g ? 'default' : 'secondary'}
                onClick={() => setGoal(g)}
                className="h-auto cursor-pointer rounded-full px-4 py-2 text-sm font-normal"
              >
                {goalLabel[g]}
              </Badge>
            ))}
          </div>
          <p className="mt-7 text-center text-sm font-medium text-muted-foreground">Following a diet?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {dietOptions.map((d) => (
              <Badge
                key={d}
                variant={goals.diet === d ? 'default' : 'secondary'}
                onClick={() => setDiet(d)}
                className="h-auto cursor-pointer rounded-full px-4 py-2 text-sm font-normal"
              >
                {dietLabel[d]}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6 flex justify-center gap-1.5">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <span key={i} className={`h-1.5 w-6 rounded-full ${i === step ? 'bg-primary' : 'bg-muted'}`} />
        ))}
      </div>
      <Button
        className="h-12 w-full rounded-2xl text-base"
        onClick={() => (isLast ? onDone() : setStep((s) => s + 1))}
      >
        {isLast ? <><Check size={18} /> Get started</> : 'Continue'}
      </Button>
    </div>
  )
}
