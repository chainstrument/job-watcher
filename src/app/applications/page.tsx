import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { APPLICATION_STATUSES, isApplicationStatus } from '@/lib/application'
import type { ApplicationStatus, Prisma } from '@/generated/prisma/client'
import { AddApplicationButton } from '@/components/ApplicationForm'
import { ApplicationRow } from '@/components/ApplicationRow'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ q?: string; status?: string }>

const OPEN_STATUSES: ApplicationStatus[] = ['APPLIED', 'INTERVIEW']

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const q = params.q?.trim()
  const status = params.status && isApplicationStatus(params.status) ? params.status : undefined

  const where: Prisma.ApplicationWhereInput = {
    ...(q && {
      OR: [
        { company: { contains: q, mode: 'insensitive' } },
        { position: { contains: q, mode: 'insensitive' } },
        { note: { contains: q, mode: 'insensitive' } },
      ],
    }),
    ...(status && { status }),
  }

  const [applications, counts] = await Promise.all([
    prisma.application.findMany({ where, orderBy: [{ appliedAt: 'desc' }, { createdAt: 'desc' }] }),
    prisma.application.groupBy({ by: ['status'], _count: { _all: true } }),
  ])
  const countByStatus = new Map(counts.map((c) => [c.status, c._count._all]))
  const total = counts.reduce((sum, c) => sum + c._count._all, 0)
  const now = new Date()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Postulé</h1>
        <p className="text-sm text-muted mt-1">Le suivi des candidatures envoyées : poste, date, statut et notes.</p>
      </div>
      <AddApplicationButton />

      {total > 0 && (
        <div className="flex flex-wrap gap-2 text-sm">
          <Link
            href={q ? `/applications?q=${encodeURIComponent(q)}` : '/applications'}
            className={`px-3 py-1.5 rounded-md border ${!status ? 'border-accent text-fg' : 'border-line text-muted hover:text-fg'}`}
          >
            Toutes <span className="tabular-nums text-subtle">{total}</span>
          </Link>
          {(Object.keys(APPLICATION_STATUSES) as ApplicationStatus[])
            .filter((s) => countByStatus.has(s))
            .map((s) => (
              <Link
                key={s}
                href={`/applications?${new URLSearchParams({ ...(q && { q }), status: s })}`}
                className={`px-3 py-1.5 rounded-md border ${status === s ? 'border-accent text-fg' : 'border-line text-muted hover:text-fg'}`}
              >
                {APPLICATION_STATUSES[s].label} <span className="tabular-nums text-subtle">{countByStatus.get(s)}</span>
              </Link>
            ))}
        </div>
      )}

      <form className="flex flex-wrap gap-2" action="/applications">
        {status && <input type="hidden" name="status" value={status} />}
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Rechercher une entreprise, un poste, une note…"
          className="flex-1 min-w-60 bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
        />
        <button type="submit" className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer">
          Rechercher
        </button>
      </form>

      {applications.length === 0 ? (
        <p className="text-center py-16 text-muted">
          {total === 0 ? 'Aucune candidature pour le moment.' : 'Aucune candidature ne correspond.'}
        </p>
      ) : (
        <div className="bg-panel border border-line rounded-lg divide-y divide-line">
          {applications.map((a) => (
            <ApplicationRow
              key={a.id}
              application={a}
              followUpDue={Boolean(a.followUpAt && a.followUpAt <= now && OPEN_STATUSES.includes(a.status))}
            />
          ))}
        </div>
      )}
    </div>
  )
}
