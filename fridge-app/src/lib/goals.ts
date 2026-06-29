import { useEffect, useState } from 'react'

const STORAGE_KEY = 'forkcast-goals'

export type Goal = 'lose' | 'gain' | 'muscle' | 'maintain'
export type Diet = 'none' | 'vegetarian' | 'vegan' | 'keto'

export type GoalsState = { goal: Goal; diet: Diet }

const DEFAULT_GOALS: GoalsState = { goal: 'maintain', diet: 'none' }

export const goalLabel: Record<Goal, string> = {
  lose: 'Lose weight',
  gain: 'Gain weight',
  muscle: 'Build muscle',
  maintain: 'Stay fit',
}

export const dietLabel: Record<Diet, string> = {
  none: 'No specific diet',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  keto: 'Keto',
}

function load(): GoalsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULT_GOALS, ...JSON.parse(raw) } : DEFAULT_GOALS
  } catch {
    return DEFAULT_GOALS
  }
}

export function useGoals() {
  const [goals, setGoals] = useState<GoalsState>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(goals))
  }, [goals])

  return { goals, setGoal: (goal: Goal) => setGoals((g) => ({ ...g, goal })), setDiet: (diet: Diet) => setGoals((g) => ({ ...g, diet })) }
}

// Calorie targets are a deliberately rough heuristic for a single dinner, not real nutrition
// science — consistent with the project's "approximate, not penny/calorie-accurate" stance.
export function goalNote(calories: number, goal: Goal): string {
  if (goal === 'lose') return calories <= 450 ? 'Fits your cutting goal' : 'A bit high for cutting — maybe a smaller portion'
  if (goal === 'gain') return calories >= 500 ? 'Good calorie density for bulking' : 'Light for bulking — consider a bigger portion or a side'
  if (goal === 'muscle') return 'Pair with a protein source to hit your target'
  return 'Fits a normal dinner'
}
