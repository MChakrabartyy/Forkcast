import { useState } from 'react'
import { Check } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { budget, budgetItems as initialItems, type BudgetItem } from '../data/mock'

function groupBySection(items: BudgetItem[]) {
  const groups: Record<string, BudgetItem[]> = {}
  for (const item of items) {
    groups[item.section] ??= []
    groups[item.section].push(item)
  }
  return groups
}

export function BudgetScreen() {
  const [items, setItems] = useState<BudgetItem[]>(initialItems)
  const toggle = (id: string) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)))

  const remainingToBuy = items.filter((i) => !i.checked).reduce((sum, i) => sum + i.price, 0)
  const pct = Math.min(100, Math.round((budget.spent / budget.weeklyBudget) * 100))
  const groups = groupBySection(items)

  return (
    <div className="space-y-6 px-4 pb-6 pt-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Budget</p>
        <h1 className="mt-0.5 text-[28px] font-semibold tracking-tight text-foreground">This week</h1>
        <p className="mt-1 text-sm text-muted-foreground">Approximate pricing, not live per-store — directionally useful, not penny-accurate.</p>
      </div>

      <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex items-end justify-between">
          <p className="text-sm text-muted-foreground">Spent so far</p>
          <p className="text-sm font-medium text-foreground">${budget.spent.toFixed(2)} / ${budget.weeklyBudget.toFixed(2)}</p>
        </div>
        <Progress
          value={pct}
          className="mt-2.5 h-2"
          indicatorClassName={pct > 90 ? 'bg-destructive' : undefined}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          ${remainingToBuy.toFixed(2)} left on this list · ${(budget.weeklyBudget - budget.spent - remainingToBuy).toFixed(2)} would remain after
        </p>
      </div>

      {Object.entries(groups).map(([section, sectionItems]) => (
        <div key={section}>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{section}</p>
          <div className="space-y-2">
            {sectionItems.map((item) => (
              <button
                key={item.id}
                onClick={() => toggle(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm transition-colors ${
                  item.checked ? 'bg-muted/60' : 'bg-card ring-1 ring-foreground/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      item.checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border'
                    }`}
                  >
                    {item.checked && <Check size={12} />}
                  </span>
                  <span className={item.checked ? 'text-muted-foreground line-through' : 'text-foreground'}>{item.name}</span>
                </div>
                <span className={item.checked ? 'text-muted-foreground' : 'font-medium text-foreground'}>
                  ${item.price.toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
