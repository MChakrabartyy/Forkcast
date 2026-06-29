import { useState } from 'react'
import { CalendarClock, HeartPulse, Wallet, Bell, LogOut, RotateCcw } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useGoals, goalLabel, dietLabel, type Goal, type Diet } from '../lib/goals'

const integrations = [
  { name: 'Google Calendar', icon: CalendarClock, connected: true },
  { name: 'WHOOP', icon: HeartPulse, connected: true },
  { name: 'Apple Health', icon: HeartPulse, connected: true },
]

const goalOptions: Goal[] = ['lose', 'gain', 'muscle', 'maintain']
const dietOptions: Diet[] = ['none', 'vegetarian', 'vegan', 'keto']

export function SettingsSheet({ open, onOpenChange, onReplayOnboarding }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onReplayOnboarding: () => void
}) {
  const { goals, setGoal, setDiet } = useGoals()
  const [budget, setBudget] = useState('120')
  const [notifySuggestion, setNotifySuggestion] = useState(true)
  const [notifyBudget, setNotifyBudget] = useState(true)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-8">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-accent text-primary">M</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-foreground">Manisha</p>
              <p className="text-sm text-muted-foreground">Household of 1</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Connected</p>
            <div className="space-y-2">
              {integrations.map(({ name, icon: Icon, connected }) => (
                <div key={name} className="flex items-center justify-between rounded-xl bg-card p-3 ring-1 ring-foreground/10">
                  <div className="flex items-center gap-2.5">
                    <Icon size={17} className="text-primary" />
                    <span className="text-sm text-foreground">{name}</span>
                  </div>
                  <Badge variant="secondary" className="h-auto rounded-full px-2 py-0.5 text-[11px]">
                    {connected ? 'Connected' : 'Connect'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Goal</p>
            <div className="flex flex-wrap gap-2">
              {goalOptions.map((g) => (
                <Badge
                  key={g}
                  variant={goals.goal === g ? 'default' : 'secondary'}
                  onClick={() => setGoal(g)}
                  className="h-auto cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-normal"
                >
                  {goalLabel[g]}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Diet</p>
            <div className="flex flex-wrap gap-2">
              {dietOptions.map((d) => (
                <Badge
                  key={d}
                  variant={goals.diet === d ? 'default' : 'secondary'}
                  onClick={() => setDiet(d)}
                  className="h-auto cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-normal"
                >
                  {dietLabel[d]}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Weekly budget</p>
            <div className="relative">
              <Wallet size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={budget} onChange={(e) => setBudget(e.target.value)} className="h-10 rounded-xl pl-9" inputMode="numeric" />
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Notifications</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl bg-card p-3 ring-1 ring-foreground/10">
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <Bell size={16} className="text-primary" /> Tonight's suggestion is ready
                </div>
                <Switch checked={notifySuggestion} onCheckedChange={setNotifySuggestion} />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-card p-3 ring-1 ring-foreground/10">
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <Bell size={16} className="text-primary" /> Budget threshold alerts
                </div>
                <Switch checked={notifyBudget} onCheckedChange={setNotifyBudget} />
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Button variant="outline" className="h-10 w-full justify-start rounded-xl" onClick={onReplayOnboarding}>
              <RotateCcw size={15} /> Replay welcome tour
            </Button>
            <Button variant="ghost" className="h-10 w-full justify-start rounded-xl text-muted-foreground">
              <LogOut size={15} /> Sign out
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
