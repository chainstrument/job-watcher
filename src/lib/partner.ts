import type { PartnerCategory } from '@/generated/prisma/client'

export const PARTNER_CATEGORIES: Record<PartnerCategory, string> = {
  JOB_BOARD: "Site d'emploi",
  PUBLIC: 'Service public / territorial',
  OPCO: 'OPCO',
  EDUCATION: 'Orientation / formation',
  CAREER_SITE: 'Site carrière',
  ATS: 'ATS (logiciel de recrutement)',
  MULTIPOSTER: 'Multidiffuseur',
  OTHER: 'Autre',
}

export function isPartnerCategory(value: string): value is PartnerCategory {
  return value in PARTNER_CATEGORIES
}

export function normalizePartnerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
