import { Clock3, Flame, DollarSign, Check } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import type { Suggestion } from '../data/mock'
import { dishIcon, dishPhoto, photoOverride, effortStyle } from '../lib/theme'
import { useGoals, goalNote } from '../lib/goals'

export function RecipeDetailSheet({ recipe, open, onOpenChange, onAccept }: {
  recipe: Suggestion | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onAccept: (s: Suggestion) => void
}) {
  const { goals } = useGoals()
  if (!recipe) return null
  const Dish = dishIcon[recipe.dishIcon]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92svh] overflow-y-auto rounded-t-3xl p-0">
        <div className="relative h-48">
          <img
            src={photoOverride[recipe.id] ?? dishPhoto[recipe.dishIcon]}
            alt={recipe.title}
            className="h-full w-full object-cover"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
          <div className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white">{recipe.cuisine}</div>
        </div>
        <SheetHeader className="px-4 pt-4">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Dish size={20} className="text-primary" /> {recipe.title}
          </SheetTitle>
        </SheetHeader>
        <div className="space-y-5 px-4 pb-8 pt-2">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Clock3 size={14} />{recipe.minutes} min</span>
            <span className="inline-flex items-center gap-1"><Flame size={14} />{recipe.calories} cal</span>
            <span className="inline-flex items-center gap-1"><DollarSign size={14} />~${recipe.costEstimate.toFixed(2)}</span>
            <span className="rounded-full px-2 py-0.5 text-[11px] font-medium text-white" style={{ background: effortStyle[recipe.effort].gradient }}>
              {effortStyle[recipe.effort].label}
            </span>
          </div>

          <div className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">
            <span className="font-medium">{goalNote(recipe.calories, goals.goal)}</span> — based on your "{goals.goal}" goal
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Ingredients</p>
            <ul className="space-y-1.5 text-sm text-foreground">
              {recipe.ingredients.map((ing) => (
                <li key={ing} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" /> {ing}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Steps</p>
            <ol className="space-y-3 text-sm text-foreground">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <Button className="h-12 w-full rounded-2xl" onClick={() => onAccept(recipe)}>
            <Check size={18} /> Cook this tonight
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
