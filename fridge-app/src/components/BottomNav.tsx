import { UtensilsCrossed, Compass, Refrigerator, Wallet } from 'lucide-react'

export type Tab = 'tonight' | 'discover' | 'pantry' | 'budget'

const items: { id: Tab; label: string; icon: typeof UtensilsCrossed }[] = [
  { id: 'tonight', label: 'Tonight', icon: UtensilsCrossed },
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'pantry', label: 'Pantry', icon: Refrigerator },
  { id: 'budget', label: 'Budget', icon: Wallet },
]

export function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav
      className="grid grid-cols-4 gap-1 border-t border-border bg-card/95 p-2 backdrop-blur"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.5rem)' }}
    >
      {items.map(({ id, label, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition-colors ${
              isActive ? 'bg-accent text-primary' : 'text-muted-foreground'
            }`}
          >
            <Icon size={20} strokeWidth={isActive ? 2.3 : 1.9} />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
