import type { Source } from '@/generated/prisma/client'
import type { Collector, NormalizedJob } from './types'
import { extractStack } from '@/lib/extract-stack'
import { getFranceTravailToken } from '@/lib/france-travail-auth'

const PAGE_SIZE = 150
const MAX_PAGES = 3

type FranceTravailOffer = {
  id: string
  intitule: string
  description?: string
  dateCreation?: string
  lieuTravail?: { libelle?: string }
  entreprise?: { nom?: string }
  typeContrat?: string
  typeContratLibelle?: string
  origineOffre?: { urlOrigine?: string }
}

export class FranceTravailCollector implements Collector {
  async collect(source: Source): Promise<NormalizedJob[]> {
    const token = await getFranceTravailToken('api_offresdemploiv2 o2dsoffre')
    const offers: FranceTravailOffer[] = []

    for (let page = 0; page < MAX_PAGES; page++) {
      const url = new URL(source.url)
      url.searchParams.set('range', `${page * PAGE_SIZE}-${(page + 1) * PAGE_SIZE - 1}`)

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      })
      // 204 = aucun résultat, 206 = page partielle (d'autres pages existent)
      if (res.status === 204) break
      if (!res.ok) {
        throw new Error(`France Travail search ${res.status}: ${await res.text()}`)
      }

      const data: { resultats?: FranceTravailOffer[] } = await res.json()
      const batch = data.resultats ?? []
      offers.push(...batch)
      if (res.status !== 206 || batch.length < PAGE_SIZE) break
    }

    return offers.map((offer) => ({
      externalId: offer.id,
      title: offer.intitule,
      company: offer.entreprise?.nom || undefined,
      location: offer.lieuTravail?.libelle || undefined,
      contractType: offer.typeContratLibelle || offer.typeContrat || undefined,
      stack: extractStack([offer.intitule, offer.description].join(' ')),
      description: offer.description?.slice(0, 1000),
      url:
        offer.origineOffre?.urlOrigine ||
        `https://candidat.francetravail.fr/offres/recherche/detail/${offer.id}`,
      publishedAt: offer.dateCreation ? new Date(offer.dateCreation) : undefined,
    }))
  }
}
