import { useState } from 'react'
import { Sun, Moon, Settings as SettingsIcon } from 'lucide-react'
import { BottomNav, type Tab } from './components/BottomNav'
import { TonightScreen } from './components/TonightScreen'
import { DiscoverScreen } from './components/DiscoverScreen'
import { PantryScreen } from './components/PantryScreen'
import { BudgetScreen } from './components/BudgetScreen'
import { SettingsSheet } from './components/SettingsSheet'
import { Onboarding } from './components/Onboarding'
import { RecipeDetailSheet } from './components/RecipeDetailSheet'
import { useTheme } from './hooks/useTheme'
import type { Suggestion } from './data/mock'

const ONBOARDING_KEY = 'forkcast-onboarded'

export default function App() {
  const [tab, setTab] = useState<Tab>('tonight')
  const [plan, setPlan] = useState<Suggestion | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [viewingRecipe, setViewingRecipe] = useState<Suggestion | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem(ONBOARDING_KEY))
  const { isDark, toggle } = useTheme()

  function acceptPlan(s: Suggestion) {
    setPlan(s)
    setViewingRecipe(null)
    setTab('tonight')
  }

  function finishOnboarding() {
    localStorage.setItem(ONBOARDING_KEY, '1')
    setShowOnboarding(false)
  }

  if (showOnboarding) {
    return <Onboarding onDone={finishOnboarding} />
  }

  return (
    <div className="mx-auto flex h-[100svh] max-w-md flex-col bg-background">
      <div className="relative flex-1 overflow-y-auto" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="absolute right-4 z-10 flex gap-2" style={{ top: 'calc(env(safe-area-inset-top) + 1rem)' }}>
          <button
            onClick={toggle}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm ring-1 ring-foreground/10"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm ring-1 ring-foreground/10"
          >
            <SettingsIcon size={16} />
          </button>
        </div>
        {tab === 'tonight' && <TonightScreen plan={plan} onAccept={acceptPlan} onViewDetail={setViewingRecipe} />}
        {tab === 'discover' && <DiscoverScreen onAccept={acceptPlan} onViewDetail={setViewingRecipe} />}
        {tab === 'pantry' && <PantryScreen />}
        {tab === 'budget' && <BudgetScreen />}
      </div>
      <BottomNav active={tab} onChange={setTab} />
      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onReplayOnboarding={() => {
          setSettingsOpen(false)
          setShowOnboarding(true)
        }}
      />
      <RecipeDetailSheet
        recipe={viewingRecipe}
        open={!!viewingRecipe}
        onOpenChange={(open) => !open && setViewingRecipe(null)}
        onAccept={acceptPlan}
      />
    </div>
  )
}
