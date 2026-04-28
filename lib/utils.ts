import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Detect base direction of a string by first strong-directional character.
 * Returns 'rtl' for Arabic/Hebrew/Farsi, 'ltr' otherwise.
 */
export function detectDir(text: string): 'rtl' | 'ltr' {
  if (!text) return 'ltr'
  const rtl = /[֑-߿‏‫‮יִ-﷽ﹰ-ﻼ]/
  return rtl.test(text) ? 'rtl' : 'ltr'
}
