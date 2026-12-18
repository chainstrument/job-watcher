import type { ApplicationStatus } from '@/generated/prisma/client'

export const APPLICATION_STATUSES: Record<ApplicationStatus, { label: string; className: string }> = {
  APPLIED: { label: 'Envoyée', className: 'bg-accent-strong/20 text-accent' },
  INTERVIEW: { label: 'Entretien', className: 'bg-amber-400/15 text-amber-300' },
  OFFER: { label: 'Offre reçue', className: 'bg-emerald-400/15 text-emerald-300' },
  REJECTED: { label: 'Refusée', className: 'bg-red-400/15 text-red-300' },
  NO_RESPONSE: { label: 'Sans réponse', className: 'bg-raised text-subtle' },
  WITHDRAWN: { label: 'Abandonnée', className: 'bg-raised text-subtle' },
}

export function isApplicationStatus(value: string): value is ApplicationStatus {
  return value in APPLICATION_STATUSES
}

export function toDateInput(date: Date | null | undefined): string {
  return date ? date.toISOString().slice(0, 10) : ''
}

export function parseDateInput(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return new Date(`${value}T00:00:00Z`)
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
