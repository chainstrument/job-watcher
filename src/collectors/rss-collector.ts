import crypto from 'crypto'
import Parser from 'rss-parser'
import type { Source } from '@/generated/prisma/client'
import type { Collector, NormalizedJob } from './types'
import { extractStack } from '@/lib/extract-stack'

const parser = new Parser({
  customFields: {
    item: ['author', 'dc:creator'],
  },
})

function stableId(url: string): string {
  return crypto.createHash('sha1').update(url).digest('hex')
}

export class RSSCollector implements Collector {
  async collect(source: Source): Promise<NormalizedJob[]> {
    const feed = await parser.parseURL(source.url)

    return feed.items.map((item) => {
      const url = item.link ?? item.guid ?? ''
      const rawText = [item.title, item.contentSnippet, item.content].join(' ')

      return {
        externalId: stableId(url || item.guid || item.title || ''),
        title: item.title ?? 'Sans titre',
        company: (item as unknown as Record<string, string>)['author'] ?? (item as unknown as Record<string, string>)['dc:creator'] ?? undefined,
        location: undefined,
        contractType: undefined,
        stack: extractStack(rawText),
        description: item.contentSnippet?.slice(0, 1000),
        url,
        publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
      }
    })
  }
}
