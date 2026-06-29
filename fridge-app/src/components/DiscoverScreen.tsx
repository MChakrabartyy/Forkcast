import { useMemo, useState } from 'react'
import { ChevronLeft, Compass, Sparkles } from 'lucide-react'
import { SuggestionCard } from './SuggestionCard'
import { SwipeDeck } from './SwipeDeck'
import { recipePool, compatibleWithDiet, type Suggestion } from '../data/mock'
import { allCuisines, cuisineIcon, type Cuisine } from '../lib/theme'
import { usePreferences } from '../lib/preferences'
import { useGoals } from '../lib/goals'

type Mode = 'menu' | 'cuisine-grid' | 'cuisine-results' | 'swipe'

export function DiscoverScreen({ onAccept, onViewDetail }: { onAccept: (s: Suggestion) => void; onViewDetail: (s: Suggestion) => void }) {
  const [mode, setMode] = useState<Mode>('menu')
  const [cuisine, setCuisine] = useState<Cuisine | null>(null)
  const { record, scoreFor } = usePreferences()
  const { goals } = useGoals()

  const orderedCuisines = useMemo(
    () => [...allCuisines].sort((a, b) => scoreFor(b) - scoreFor(a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode],
  )

  const cuisineResults = cuisine
    ? recipePool.filter((r) => r.cuisine === cuisine && compatibleWithDiet(r, goals.diet)).slice(0, 3)
    : []

  const swipeDeck = useMemo(
    () => recipePool.filter((r) => compatibleWithDiet(r, goals.diet)).sort((a, b) => scoreFor(b.cuisine) - scoreFor(a.cuisine)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode],
  )

  function back() {
    if (mode === 'cuisine-results') setMode('cuisine-grid')
    else setMode('menu')
    setCuisine(null)
  }

  return (
    <div className="space-y-5 px-4 pb-6 pt-6">
      <div className="flex items-center gap-2">
        {mode !== 'menu' && (
          <button onClick={back} aria-label="Back" className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground">
            <ChevronLeft size={20} />
          </button>
        )}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Discover</p>
          <h1 className="mt-0.5 text-[28px] font-semibold tracking-tight text-foreground">
            {mode === 'menu' && "Not sure what you want?"}
            {mode === 'cuisine-grid' && 'Pick a cuisine'}
            {mode === 'cuisine-results' && cuisine}
            {mode === 'swipe' && 'Surprise me'}
          </h1>
        </div>
      </div>

      {mode === 'menu' && (
        <div className="space-y-3">
          <button
            onClick={() => setMode('cuisine-grid')}
            className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left shadow-sm ring-1 ring-foreground/10"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <Compass size={22} />
            </div>
            <div>
              <p className="font-medium text-foreground">Browse by cuisine</p>
              <p className="text-sm text-muted-foreground">Pick a flavor, get 3 options tonight</p>
            </div>
          </button>
          <button
            onClick={() => setMode('swipe')}
            className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left shadow-sm ring-1 ring-foreground/10"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="font-medium text-foreground">Surprise me</p>
              <p className="text-sm text-muted-foreground">Swipe through options — right to cook, left to pass</p>
            </div>
          </button>
        </div>
      )}

      {mode === 'cuisine-grid' && (
        <div className="grid grid-cols-2 gap-3">
          {orderedCuisines.map((c) => {
            const Icon = cuisineIcon[c]
            const score = scoreFor(c)
            return (
              <button
                key={c}
                onClick={() => {
                  setCuisine(c)
                  setMode('cuisine-results')
                }}
                className="flex flex-col items-start gap-2 rounded-2xl bg-card p-4 text-left shadow-sm ring-1 ring-foreground/10"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                  <Icon size={20} />
                </div>
                <p className="font-medium text-foreground">{c}</p>
                {score > 0 && <p className="text-xs text-emerald-600 dark:text-emerald-400">Your kind of food</p>}
              </button>
            )
          })}
        </div>
      )}

      {mode === 'cuisine-results' && (
        <div className="space-y-3">
          {cuisineResults.length === 0 && (
            <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Nothing in {cuisine} fits your diet right now — try another cuisine.
            </p>
          )}
          {cuisineResults.map((s) => (
            <SuggestionCard key={s.id} s={s} big onAccept={() => onAccept(s)} onViewDetail={() => onViewDetail(s)} />
          ))}
        </div>
      )}

      {mode === 'swipe' && (
        <SwipeDeck
          cards={swipeDeck}
          onSwipe={(s, liked) => {
            record(s.cuisine, liked)
            if (liked) onAccept(s)
          }}
        />
      )}
    </div>
  )
}
