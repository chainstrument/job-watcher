import { prisma } from '@/lib/prisma'
import { getFranceTravailToken } from '@/lib/france-travail-auth'

const SEARCH_URL = 'https://api.francetravail.io/partenaire/labonneboite/v2/recherche'
const PAGE_SIZE = 100
const MAX_PAGES = 30
// L'API limite à 2 appels/seconde
const DELAY_MS = 600

export const IT_ROMES: Record<string, string> = {
  M1801: 'Admin SI',
  M1802: 'Systèmes & réseaux',
  M1803: 'DSI',
  M1805: 'Développement',
  M1806: 'Conseil SI',
  M1810: 'Exploitation',
}

const PARIS_CITYCODE = '75056'
// 80 km depuis Paris couvre l'Île-de-France ; on filtre ensuite sur la région
const DISTANCE_KM = 80
const REGION = 'Île-de-France'

type LBBCompany = {
  siret: string
  rome: string
  company_name: string
  office_name?: string
  naf_label?: string
  city: string
  postcode: string
  department_number: string
  region: string
  headcount_min?: number
  headcount_max?: number
  hiring_potential: number
  is_high_potential: boolean
}

async function fetchCompanies(): Promise<LBBCompany[]> {
  const token = await getFranceTravailToken('api_labonneboitev2 search office')
  const items: LBBCompany[] = []

  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1) await new Promise((r) => setTimeout(r, DELAY_MS))

    const params = new URLSearchParams([
      ...Object.keys(IT_ROMES).map((rome) => ['rome', rome]),
      ['citycode', PARIS_CITYCODE],
      ['distance', String(DISTANCE_KM)],
      ['page_size', String(PAGE_SIZE)],
      ['page', String(page)],
    ])
    const res = await fetch(`${SEARCH_URL}?${params}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (!res.ok) {
      throw new Error(`La Bonne Boîte ${res.status}: ${await res.text()}`)
    }

    const data: { hits: number; items: LBBCompany[] } = await res.json()
    items.push(...data.items)
    if (data.items.length < PAGE_SIZE || page * PAGE_SIZE >= data.hits) break
  }

  return items.filter((item) => item.region === REGION)
}

export async function syncCompanies(): Promise<number> {
  const items = await fetchCompanies()

  const bySiret = new Map<string, LBBCompany & { romes: Set<string> }>()
  for (const item of items) {
    const existing = bySiret.get(item.siret)
    if (existing) {
      existing.romes.add(item.rome)
      if (item.hiring_potential > existing.hiring_potential) {
        existing.hiring_potential = item.hiring_potential
        existing.is_high_potential = item.is_high_potential
      }
    } else {
      bySiret.set(item.siret, { ...item, romes: new Set([item.rome]) })
    }
  }

  const data = [...bySiret.values()].map((c) => ({
    siret: c.siret,
    name: c.office_name ? `${c.company_name} — ${c.office_name}` : c.company_name,
    nafLabel: c.naf_label || null,
    city: c.city,
    postcode: c.postcode,
    department: c.department_number,
    headcountMin: c.headcount_min || null,
    headcountMax: c.headcount_max || null,
    hiringPotential: c.hiring_potential,
    isHighPotential: c.is_high_potential,
    romes: [...c.romes],
  }))

  await prisma.$transaction([
    prisma.company.deleteMany({ where: { markedAt: null } }),
    prisma.company.createMany({ data, skipDuplicates: true }),
  ])
  return data.length
}
