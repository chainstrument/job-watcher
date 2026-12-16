import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { companyHref, normalizeCompanyName } from '@/lib/company'
import { daysAgo, timeAgo } from '@/lib/time-ago'
import type { ManualCompany, Prisma } from '@/generated/prisma/client'
import { AddCompanyForm } from '@/components/AddCompanyForm'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 30
const RECENT_DAYS = 30

type SearchParams = Promise<{ q?: string; sort?: string; page?: string }>

type Row = { name: string; total: number; lastPublishedAt: Date | null; manual: ManualCompany | null }

const SORTS = {
  recent: {
    label: 'Offre la plus récente',
    compare: (a: Row, b: Row) => (b.lastPublishedAt?.getTime() ?? -Infinity) - (a.lastPublishedAt?.getTime() ?? -Infinity),
  },
  count: { label: "Nombre d'offres", compare: (a: Row, b: Row) => b.total - a.total },
  name: { label: 'Nom', compare: () => 0 },
} satisfies Record<string, { label: string; compare: (a: Row, b: Row) => number }>

type SortKey = keyof typeof SORTS

function buildHref(params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString()
  return qs ? `/companies?${qs}` : '/companies'
}

export default async function CompaniesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const q = params.q?.trim()
  const sort: SortKey = params.sort && params.sort in SORTS ? (params.sort as SortKey) : 'recent'
  const page = Math.max(1, Number(params.page ?? 1))

  const where: Prisma.JobWhereInput = {
    company: q ? { contains: q, mode: 'insensitive' } : { not: null },
  }

  const [allGroups, lbbCompanies, manualCompanies] = await Promise.all([
    prisma.job.groupBy({ by: ['company'], where, _count: { company: true }, _max: { publishedAt: true } }),
    prisma.company.findMany({ select: { name: true, hiringPotential: true } }),
    prisma.manualCompany.findMany(q ? { where: { name: { contains: q, mode: 'insensitive' } } } : undefined),
  ])

  const manualByName = new Map(manualCompanies.map((m) => [m.normalizedName, m]))
  const rows: Row[] = allGroups.map((g) => {
    const key = normalizeCompanyName(g.company!)
    const manual = manualByName.get(key) ?? null
    manualByName.delete(key)
    return { name: g.company!, total: g._count.company, lastPublishedAt: g._max.publishedAt, manual }
  })
  for (const manual of manualByName.values()) rows.push({ name: manual.name, total: 0, lastPublishedAt: null, manual })
  rows.sort((a, b) => SORTS[sort].compare(a, b) || a.name.localeCompare(b.name, 'fr'))

  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const groups = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const names = groups.filter((g) => g.total > 0).map((g) => g.name)
  const since = daysAgo(RECENT_DAYS)
  const [recentCounts, locations] = await Promise.all([
    prisma.job.groupBy({
      by: ['company'],
      where: { company: { in: names }, publishedAt: { gte: since } },
      _count: { company: true },
    }),
    prisma.job.findMany({
      where: { company: { in: names }, location: { not: null } },
      select: { company: true, location: true },
      distinct: ['company', 'location'],
    }),
  ])
  const recentByName = new Map(recentCounts.map((r) => [r.company!, r._count.company]))
  const locationsByName = new Map<string, string[]>()
  for (const l of locations) {
    const list = locationsByName.get(l.company!) ?? []
    list.push(l.location!)
    locationsByName.set(l.company!, list)
  }
  const lbbByName = new Map(lbbCompanies.map((c) => [normalizeCompanyName(c.name), c.hiringPotential]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Entreprises</h1>
        <p className="text-sm text-muted mt-1">
          Les entreprises qui recrutent ou ont recruté, avec leurs offres actuelles et passées.
        </p>
      </div>
      <AddCompanyForm />

      <form className="flex flex-wrap gap-2" action="/companies">
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Rechercher une entreprise…"
          className="flex-1 min-w-60 bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
        />
        <select
          name="sort"
          defaultValue={sort}
          className="bg-panel border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-accent"
        >
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>
              Tri : {s.label}
            </option>
          ))}
        </select>
        <button type="submit" className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer">
          Rechercher
        </button>
      </form>

      <p className="text-sm text-muted">
        {total} entreprise{total > 1 ? 's' : ''}
      </p>

      {groups.length === 0 ? (
        <p className="text-center py-16 text-muted">Aucune entreprise ne correspond.</p>
      ) : (
        <div className="bg-panel border border-line rounded-lg divide-y divide-line">
          {groups.map((g) => {
            const name = g.name
            const recent = recentByName.get(name) ?? 0
            const total = g.total
            const locs = locationsByName.get(name) ?? (g.manual?.location ? [g.manual.location] : [])
            const potential = lbbByName.get(normalizeCompanyName(name))
            return (
              <Link
                key={name}
                href={companyHref(name)}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-raised/50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-fg truncate">{name}</span>
                    {g.manual && (
                      <span className="shrink-0 text-[11px] bg-accent-strong/20 text-accent px-1.5 py-0.5 rounded" title="Ajoutée manuellement">
                        Ajout manuel
                      </span>
                    )}
                    {potential !== undefined && (
                      <span className="shrink-0 text-[11px] bg-emerald-400/15 text-emerald-300 px-1.5 py-0.5 rounded" title="Présente dans La Bonne Boîte">
                        La Bonne Boîte · {potential.toFixed(0)}
                      </span>
                    )}
                  </div>
                  {locs.length > 0 && (
                    <div className="text-xs text-subtle truncate mt-0.5">
                      {locs.slice(0, 3).join(' · ')}
                      {locs.length > 3 && ` · +${locs.length - 3}`}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-6 shrink-0 text-sm">
                  <div className="text-right">
                    <div className="tabular-nums">
                      <span className={recent > 0 ? 'text-fg font-medium' : 'text-subtle'}>{recent}</span>
                      <span className="text-subtle"> / {total}</span>
                    </div>
                    <div className="text-[11px] text-subtle">récentes / total</div>
                  </div>
                  <div className="w-24 text-right text-xs text-muted">
                    {g.lastPublishedAt ? timeAgo(g.lastPublishedAt) : '—'}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link href={buildHref({ q, sort: params.sort, page: String(page - 1) })} className="text-muted hover:text-fg">
              ← Précédent
            </Link>
          )}
          <span className="text-subtle tabular-nums">
            Page {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link href={buildHref({ q, sort: params.sort, page: String(page + 1) })} className="text-muted hover:text-fg">
              Suivant →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
