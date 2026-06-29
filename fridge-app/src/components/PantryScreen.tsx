import { useState } from 'react'
import { Plus, X, Search, Receipt } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ReceiptScanSheet } from './ReceiptScanSheet'
import { pantryItems as initialItems, suggestedAddChips, type PantryItem } from '../data/mock'

function agingTone(days: number) {
  if (days >= 5) return 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
  if (days >= 3) return 'border-border bg-card'
  return 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40'
}

function agingLabel(days: number) {
  if (days === 0) return 'added today'
  if (days === 1) return 'added yesterday'
  return `added ${days}d ago`
}

export function PantryScreen() {
  const [items, setItems] = useState<PantryItem[]>(initialItems)
  const [query, setQuery] = useState('')
  const [scanOpen, setScanOpen] = useState(false)

  function addItem(name: string) {
    if (!name.trim()) return
    setItems((prev) => [{ id: crypto.randomUUID(), name: name.trim(), addedDaysAgo: 0 }, ...prev])
    setQuery('')
  }

  function addItems(names: string[]) {
    setItems((prev) => [...names.map((name) => ({ id: crypto.randomUUID(), name, addedDaysAgo: 0 })), ...prev])
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-6 px-4 pb-6 pt-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Pantry</p>
        <h1 className="mt-0.5 text-[28px] font-semibold tracking-tight text-foreground">What's around</h1>
        <p className="mt-1 text-sm text-muted-foreground">A rough sense of what's on hand — not a full inventory. Items quietly fade after a week if you don't confirm them.</p>
      </div>

      <Button variant="outline" className="h-11 w-full rounded-2xl" onClick={() => setScanOpen(true)}>
        <Receipt size={16} /> Scan a grocery receipt
      </Button>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem(query)}
          placeholder="Just got something? Add it"
          className="h-11 rounded-2xl pl-9 pr-10 shadow-sm"
        />
        {query && (
          <Button
            size="icon"
            onClick={() => addItem(query)}
            className="absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full"
          >
            <Plus size={14} />
          </Button>
        )}
      </div>

      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {suggestedAddChips.map((chip) => (
            <Badge
              key={chip}
              variant="secondary"
              onClick={() => addItem(chip)}
              className="h-auto cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-normal active:scale-95"
            >
              + {chip}
            </Badge>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Currently around ({items.length})</p>
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${agingTone(item.addedDaysAgo)}`}
            >
              <div>
                <p className="text-sm font-medium text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">{agingLabel(item.addedDaysAgo)}</p>
              </div>
              <button onClick={() => removeItem(item.id)} className="text-muted-foreground/70">
                <X size={16} />
              </button>
            </div>
          ))}
          {items.length === 0 && (
            <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              Nothing logged yet — add a couple of things to get tonight's suggestion.
            </p>
          )}
        </div>
      </div>
      <ReceiptScanSheet open={scanOpen} onOpenChange={setScanOpen} onItemsFound={addItems} />
    </div>
  )
}
