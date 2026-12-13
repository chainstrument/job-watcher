import type { Source } from '@/generated/prisma/client'
import type { Collector, NormalizedJob } from './types'
import { extractStack } from '@/lib/extract-stack'

const PAGE_SIZE = 50
const MAX_PAGES = 4

type AdzunaJob = {
  id: string
  title: string
  description?: string
  created?: string
  redirect_url: string
  company?: { display_name?: string }
  location?: { display_name?: string }
  contract_type?: 'permanent' | 'contract'
}

const CONTRACT_LABELS: Record<string, string> = {
  permanent: 'CDI',
  contract: 'CDD',
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, '').trim()
}

export class AdzunaCollector implements Collector {
  async collect(source: Source): Promise<NormalizedJob[]> {
    const appId = process.env.ADZUNA_APP_ID
    const appKey = process.env.ADZUNA_APP_KEY
    if (!appId || !appKey) {
      throw new Error('ADZUNA_APP_ID / ADZUNA_APP_KEY manquants')
    }

    const jobs: AdzunaJob[] = []

    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = new URL(source.url)
      url.pathname = url.pathname.replace(/\/search\/\d+$/, `/search/${page}`)
      url.searchParams.set('app_id', appId)
      url.searchParams.set('app_key', appKey)
      url.searchParams.set('results_per_page', String(PAGE_SIZE))

      const res = await fetch(url, { headers: { Accept: 'application/json' } })
      if (!res.ok) {
        throw new Error(`Adzuna ${res.status}: ${(await res.text()).slice(0, 200)}`)
      }

      const data: { count: number; results: AdzunaJob[] } = await res.json()
      jobs.push(...data.results)
      if (data.results.length < PAGE_SIZE || page * PAGE_SIZE >= data.count) break
    }

    return jobs.map((job) => {
      const title = stripHtml(job.title)
      const description = job.description ? stripHtml(job.description) : undefined
      return {
        externalId: String(job.id),
        title,
        company: job.company?.display_name || undefined,
        location: job.location?.display_name || undefined,
        contractType: job.contract_type ? CONTRACT_LABELS[job.contract_type] : undefined,
        stack: extractStack([title, description].join(' ')),
        description,
        url: job.redirect_url,
        publishedAt: job.created ? new Date(job.created) : undefined,
      }
    })
  }
}
