import {
  Sun, Sunset, Moon, Soup, Citrus, Egg, Pizza, Sandwich, Salad, Fish, Beef, Drumstick, Wheat,
  type LucideIcon,
} from 'lucide-react'

export type Effort = 'quick' | 'moderate' | 'relaxed'

export const effortStyle: Record<Effort, { gradient: string; icon: LucideIcon; label: string }> = {
  quick: {
    gradient: 'linear-gradient(165deg, #fbbf24 0%, #ea580c 60%, #9a3412 100%)',
    icon: Sun,
    label: 'Quick',
  },
  moderate: {
    gradient: 'linear-gradient(165deg, #fb7185 0%, #e11d48 60%, #881337 100%)',
    icon: Sunset,
    label: 'Moderate',
  },
  relaxed: {
    gradient: 'linear-gradient(165deg, #34d399 0%, #15803d 60%, #14532d 100%)',
    icon: Moon,
    label: 'Relaxed',
  },
}

export function effortFromMinutes(minutes: number): Effort {
  if (minutes <= 15) return 'quick'
  if (minutes <= 25) return 'moderate'
  return 'relaxed'
}

export type DishIconKey = 'soup' | 'citrus' | 'egg' | 'pizza' | 'sandwich' | 'salad' | 'fish' | 'beef' | 'drumstick' | 'wheat'

export const dishIcon: Record<DishIconKey, LucideIcon> = {
  soup: Soup,
  citrus: Citrus,
  egg: Egg,
  pizza: Pizza,
  sandwich: Sandwich,
  salad: Salad,
  fish: Fish,
  beef: Beef,
  drumstick: Drumstick,
  wheat: Wheat,
}

function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?w=800&q=70&fm=jpg&fit=crop&auto=format`
}

// Verified-loading Unsplash photos, one per dish category (see SkillsAndMCPs.md for sourcing notes).
// Per-recipe overrides for dishes where the category-default photo is a poor fit (e.g. an
// Indian curry shouldn't show the same photo as a Mexican taco just because both are
// tagged "drumstick"). Keyed by recipe id; falls back to dishPhoto[dishIcon] otherwise.
export const photoOverride: Record<string, string> = {
  'in-1': unsplash('1708782344490-9026aaa5eec7'),
  'in-2': unsplash('1742599361498-79824d24e355'),
  'jp-2': unsplash('1708782344490-9026aaa5eec7'),
}

export const dishPhoto: Record<DishIconKey, string> = {
  soup: unsplash('1476124369491-e7addf5db371'),
  beef: unsplash('1556816238-6c9caf68f140'),
  drumstick: unsplash('1648437595587-e6a8b0cdf1f9'),
  fish: unsplash('1657895116421-c1c9596d8dd2'),
  sandwich: unsplash('1737513916865-63c7fd3b67a7'),
  wheat: unsplash('1755594461640-b800c6bafdfa'),
  salad: unsplash('1612488261779-be3483951c46'),
  egg: unsplash('1608475861994-cf7af0f0c1be'),
  pizza: unsplash('1640547587776-4d9256b6f6ed'),
  citrus: unsplash('1642102903996-cdad15f5dcdd'),
}

export type Cuisine = 'Italian' | 'Mexican' | 'Indian' | 'Japanese' | 'Mediterranean' | 'American'

export const cuisineIcon: Record<Cuisine, LucideIcon> = {
  Italian: Pizza,
  Mexican: Drumstick,
  Indian: Soup,
  Japanese: Fish,
  Mediterranean: Salad,
  American: Beef,
}

export const allCuisines: Cuisine[] = ['Italian', 'Mexican', 'Indian', 'Japanese', 'Mediterranean', 'American']
