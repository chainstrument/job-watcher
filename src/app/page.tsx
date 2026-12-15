import { Suspense } from 'react'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { JobCard } from '@/components/JobCard'
import { FilterBar } from '@/components/FilterBar'
import type { Prisma } from '@/generated/prisma/client'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

type SearchParams = Promise<{ q?: string; contract?: string; status?: string; page?: string }>

const STATUS_FILTERS: Record<string, Prisma.JobWhereInput> = {
  todo: { OR: [{ userStatus: null }, { userStatus: { status: { in: ['NEW', 'SEEN'] } } }] },
  saved: { userStatus: { status: 'SAVED' } },
  ignored: { userStatus: { status: 'IGNORED' } },
  all: {},
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const { q, contract } = params
  const status = params.status && params.status in STATUS_FILTERS ? params.status : 'todo'
  const page = Math.max(1, Number(params.page ?? 1))

  const where: Prisma.JobWhereInput = {
    AND: [
      STATUS_FILTERS[status],
      q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { company: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {},
      contract ? { contractType: contract } : {},
    ],
  }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        source: { select: { name: true, type: true } },
        userStatus: { select: { status: true } },
      },
    }),
    prisma.job.count({ where }),
  ])
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  function pageHref(target: number): string {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (contract) next.set('contract', contract)
    if (params.status) next.set('status', params.status)
    next.set('page', String(target))
    return `/?${next.toString()}`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-semibold">Offres</h1>
          <p className="text-sm text-muted mt-1">
            {total} offre{total > 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <Suspense>
        <FilterBar status={status} />
      </Suspense>

      {jobs.length === 0 ? (
        <p className="text-center py-16 text-muted">Aucune offre ne correspond à ces critères.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} />
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 text-sm">
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className="px-3 py-1.5 border border-line rounded-md text-muted hover:text-fg hover:border-line-strong">
                  ← Précédent
                </Link>
              ) : <span className="w-24" />}
              <span className="text-subtle tabular-nums">
                Page {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={pageHref(page + 1)} className="px-3 py-1.5 border border-line rounded-md text-muted hover:text-fg hover:border-line-strong">
                  Suivant →
                </Link>
              ) : <span className="w-24" />}
            </div>
          )}
        </>
      )}
    </div>
  )
}
