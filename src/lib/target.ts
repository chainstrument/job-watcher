import type { TargetPriority } from '@/generated/prisma/client'

export const TARGET_PRIORITIES: Record<TargetPriority, { label: string; rank: number; className: string }> = {
  HIGH: { label: 'Haute', rank: 0, className: 'bg-red-400/15 text-red-300' },
  MEDIUM: { label: 'Moyenne', rank: 1, className: 'bg-accent-strong/20 text-accent' },
  LOW: { label: 'Basse', rank: 2, className: 'bg-raised text-subtle' },
}

export function isTargetPriority(value: string): value is TargetPriority {
  return Object.hasOwn(TARGET_PRIORITIES, value)
}

export function searchKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#.]+/gu, ' ')
    .trim()
}

export function parseTags(value: string): string[] {
  const byKey = new Map<string, string>()
  for (const raw of value.split(',')) {
    const tag = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ').trim().toLowerCase()
    const key = searchKey(tag)
    if (key && !byKey.has(key)) byKey.set(key, tag)
  }
  return [...byKey.values()]
}

export function parisDistrictTag(postcode: string | null | undefined): string | undefined {
  const match = postcode?.match(/^75[01](\d{2})$/)
  const district = Number(match?.[1])
  if (!district || district > 20) return undefined
  return `paris ${district}${district === 1 ? 'er' : 'e'}`
}

export type TargetPrefill = {
  name: string
  website?: string | null
  location?: string | null
  position?: string | null
  offerUrl?: string | null
  tags?: string | null
}

export function targetHref(prefill: TargetPrefill): string {
  const entries = Object.entries(prefill).filter((e): e is [string, string] => Boolean(e[1]))
  return `/targets?${new URLSearchParams(entries)}`
}
