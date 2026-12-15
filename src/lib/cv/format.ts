import type { CvSkillCategory } from '@/generated/prisma/client'

export type CvContent = {
  personal: { fullName: string; email: string | null; phone: string | null; location: string | null }
  title: string | null
  summary: string | null
  interests: string[]
  links: { label: string; url: string }[]
  experiences: {
    position: string
    company: string | null
    industry: string | null
    location: string | null
    startDate: string | null
    endDate: string | null
    isCurrent: boolean
    description: string | null
    missions: string[]
    achievements: string[]
    skills: string[]
  }[]
  educations: {
    title: string
    institution: string | null
    degree: string | null
    level: string | null
    startDate: string | null
    endDate: string | null
    description: string | null
  }[]
  skills: { name: string; category: CvSkillCategory; level: string | null; description: string | null }[]
  languages: { name: string; level: string | null }[]
  certifications: {
    name: string
    organization: string | null
    issueDate: string | null
    expirationDate: string | null
    credentialUrl: string | null
  }[]
  projects: {
    name: string
    description: string | null
    technologies: string[]
    url: string | null
    startDate: string | null
    endDate: string | null
  }[]
}

export type CvStyle = { templateId: string; accentColor: string; fontFamily: string }

export const TEMPLATES = [
  { id: 'classic', label: 'Classique' },
  { id: 'sidebar', label: 'Colonne latérale' },
  { id: 'columns', label: 'En-tête + colonne étroite' },
] as const

export const FONTS = [
  { id: 'sans', label: 'Sans-serif', css: 'var(--font-geist-sans), Helvetica, Arial, sans-serif' },
  { id: 'serif', label: 'Serif', css: 'Georgia, "Times New Roman", serif' },
] as const

export const ACCENTS = ['#2f4a8a', '#1f6f5c', '#7a2e3a', '#3d3d3d', '#8a5a1f'] as const

export const SKILL_CATEGORIES: { id: CvSkillCategory; label: string }[] = [
  { id: 'TECHNICAL', label: 'Compétences techniques' },
  { id: 'FUNCTIONAL', label: 'Compétences fonctionnelles' },
  { id: 'SOFT', label: 'Compétences comportementales' },
  { id: 'TOOL', label: 'Outils et logiciels' },
]

export function toMonth(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 7) : null
}

export function fromMonth(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return null
  return new Date(`${value}-01T00:00:00Z`)
}

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

export function formatMonth(month: string | null): string {
  if (!month) return ''
  const [y, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

export function formatPeriod(start: string | null, end: string | null, isCurrent = false): string {
  const from = formatMonth(start)
  const to = isCurrent ? "aujourd'hui" : formatMonth(end)
  if (from && to) return `${from} – ${to}`
  return from || to
}

export const VERSION_STATUSES = [
  { id: 'DRAFT', label: 'Brouillon' },
  { id: 'IN_PROGRESS', label: 'En cours de modification' },
  { id: 'VALIDATED', label: 'Validé' },
  { id: 'EXPORTED', label: 'Exporté' },
  { id: 'ARCHIVED', label: 'Archivé' },
] as const

export const CREATION_METHODS = { MANUAL: 'Manuelle', IMPORTED: 'Importée', AI: 'IA' } as const

export function formatDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', year: 'numeric' })
}
