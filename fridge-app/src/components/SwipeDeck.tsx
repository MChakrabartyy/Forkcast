import { useState } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Heart, X } from 'lucide-react'
import { SuggestionCard } from './SuggestionCard'
import type { Suggestion } from '../data/mock'

const SWIPE_THRESHOLD = 120

export function SwipeDeck({ cards, onSwipe }: { cards: Suggestion[]; onSwipe: (s: Suggestion, liked: boolean) => void }) {
  const [index, setIndex] = useState(0)
  const [exitX, setExitX] = useState(0)
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-12, 12])

  const current = cards[index]
  const next = cards[index + 1]

  function commitSwipe(liked: boolean) {
    if (!current) return
    setExitX(liked ? 600 : -600)
    onSwipe(current, liked)
    setIndex((i) => i + 1)
  }

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > SWIPE_THRESHOLD) commitSwipe(true)
    else if (info.offset.x < -SWIPE_THRESHOLD) commitSwipe(false)
  }

  if (!current) {
    return (
      <div className="flex flex-col items-center justify-center gap-1 rounded-3xl border border-dashed border-border px-6 py-16 text-center">
        <p className="font-medium text-foreground">That's everything for now</p>
        <p className="text-sm text-muted-foreground">Check back tomorrow for a fresh stack.</p>
      </div>
    )
  }

  return (
    <div>
      <div className="relative h-[330px]">
        {next && (
          <div className="absolute inset-x-3 top-2 scale-[0.96] opacity-60">
            <SuggestionCard s={next} big />
          </div>
        )}
        <AnimatePresence>
          <motion.div
            key={current.id}
            className="absolute inset-0"
            style={{ x, rotate }}
            drag="x"
            dragElastic={0.7}
            onDragEnd={handleDragEnd}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ x: exitX, opacity: 0, rotate: exitX / 20 }}
            transition={{ duration: 0.25 }}
          >
            <SuggestionCard s={current} big />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-5 flex justify-center gap-5">
        <button
          onClick={() => commitSwipe(false)}
          aria-label="Pass"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm ring-1 ring-foreground/10 active:scale-95"
        >
          <X size={22} />
        </button>
        <button
          onClick={() => commitSwipe(true)}
          aria-label="Like"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm active:scale-95"
        >
          <Heart size={22} />
        </button>
      </div>
    </div>
  )
}
