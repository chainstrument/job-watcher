import crypto from 'crypto'
import type { NormalizedJob } from '@/collectors/types'

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
}

export function computeContentHash(job: NormalizedJob): string {
  const normalized = [
    normalize(job.title),
    normalize(job.company ?? ''),
    normalize(job.location ?? ''),
    job.publishedAt ? job.publishedAt.toISOString().slice(0, 10) : '',
  ].join('|')

  return crypto.createHash('sha1').update(normalized).digest('hex')
}
