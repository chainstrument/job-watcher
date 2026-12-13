import type { SourceType } from '@/generated/prisma/client'
import { RSSCollector } from './rss-collector'
import { RemoteOKCollector } from './remoteok-collector'
import { FranceTravailCollector } from './france-travail-collector'
import { AdzunaCollector } from './adzuna-collector'
import type { Collector } from './types'

const registry: Partial<Record<SourceType, Collector>> = {
  RSS: new RSSCollector(),
  API_JSON: new RemoteOKCollector(),
  FRANCE_TRAVAIL: new FranceTravailCollector(),
  ADZUNA: new AdzunaCollector(),
}

export function getCollector(type: SourceType): Collector | null {
  return registry[type] ?? null
}
