import type { CvContent } from '@/lib/cv/format'
import { countListItems, experienceMarkdown } from '@/lib/cv/markdown'

export type LayoutCheck = { level: 'warning' | 'info'; message: string }

const LONG_TEXT = 700
const LONG_EXPERIENCE = 1400

export function checkLayout(content: CvContent): LayoutCheck[] {
  const checks: LayoutCheck[] = []
  const warn = (message: string) => checks.push({ level: 'warning', message })

  if (!content.personal.fullName) warn('Le nom complet est vide.')
  if (!content.title) warn("Aucun titre professionnel : c'est la première chose lue par un recruteur.")
  if (!content.personal.email && !content.personal.phone) warn('Aucun moyen de contact (email ou téléphone).')
  if (content.experiences.length === 0) warn('Aucune expérience renseignée.')

  for (const e of content.experiences) {
    if (!e.startDate) warn(`« ${e.position} » : date de début manquante.`)
    if (!e.isCurrent && e.startDate && !e.endDate) warn(`« ${e.position} » : date de fin manquante (ou cocher « poste actuel »).`)
    if ((experienceMarkdown(e)?.length ?? 0) > LONG_EXPERIENCE) warn(`« ${e.position} » : description très longue, risque de déséquilibrer la page.`)
    if (e.startDate && e.endDate && e.endDate < e.startDate) warn(`« ${e.position} » : la date de fin précède la date de début.`)
  }
  for (const e of content.educations) {
    if (e.startDate && e.endDate && e.endDate < e.startDate) warn(`« ${e.title} » : la date de fin précède la date de début.`)
  }
  if ((content.summary?.length ?? 0) > LONG_TEXT) warn("L'accroche dépasse 700 caractères : vise 3 à 4 lignes.")

  const bulletCount = content.experiences.reduce((n, e) => n + countListItems(experienceMarkdown(e)), 0)
  if (content.experiences.length + content.educations.length + bulletCount > 45) {
    checks.push({ level: 'info', message: 'Contenu dense : le CV tiendra probablement sur plus de deux pages.' })
  }
  return checks
}
