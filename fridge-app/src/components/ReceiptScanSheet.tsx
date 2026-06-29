import { useRef, useState } from 'react'
import { Receipt, Camera, Loader2, Check } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'

const MOCK_PARSED_ITEMS = ['Greek yogurt', 'Bell peppers', 'Ground turkey', 'Spinach', 'Canned tomatoes', 'Brown rice']

type Stage = 'idle' | 'scanning' | 'done'

export function ReceiptScanSheet({ open, onOpenChange, onItemsFound }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onItemsFound: (items: string[]) => void
}) {
  const [stage, setStage] = useState<Stage>('idle')
  const fileInput = useRef<HTMLInputElement>(null)

  function startScan() {
    setStage('scanning')
    setTimeout(() => {
      setStage('done')
      onItemsFound(MOCK_PARSED_ITEMS)
    }, 1400)
  }

  function close(open: boolean) {
    if (!open) setStage('idle')
    onOpenChange(open)
  }

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent side="bottom" className="rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Scan a receipt</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col items-center px-4 pb-8 pt-2 text-center">
          {stage === 'idle' && (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-primary">
                <Receipt size={28} strokeWidth={1.5} />
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Take a photo of your grocery receipt and we'll add what you bought to your pantry.
              </p>
              <input ref={fileInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={startScan} />
              <Button className="mt-5 h-11 w-full rounded-xl" onClick={() => fileInput.current?.click()}>
                <Camera size={16} /> Take a photo
              </Button>
              <Button variant="outline" className="mt-2 h-11 w-full rounded-xl" onClick={startScan}>
                Use a sample receipt
              </Button>
            </>
          )}
          {stage === 'scanning' && (
            <>
              <Loader2 size={32} className="mt-6 animate-spin text-primary" />
              <p className="mt-4 text-sm text-muted-foreground">Reading your receipt…</p>
            </>
          )}
          {stage === 'done' && (
            <>
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                <Check size={28} />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">Added {MOCK_PARSED_ITEMS.length} items to your pantry</p>
              <p className="mt-1 text-xs text-muted-foreground">{MOCK_PARSED_ITEMS.join(' · ')}</p>
              <Button className="mt-5 h-11 w-full rounded-xl" onClick={() => close(false)}>Done</Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
