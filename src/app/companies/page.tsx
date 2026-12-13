import Link from 'next/link'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { IT_ROMES, syncCompanies } from '@/lib/la-bonne-boite'
import type { Prisma } from '@/generated/prisma/client'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DEPARTMENTS: Record<string, string> = {
  '75': 'Paris',
  '77': 'Seine-et-Marne',
  '78': 'Yvelines',
  '91': 'Essonne',
  '92': 'Hauts-de-Seine',
  '93': 'Seine-Saint-Denis',
  '94': 'Val-de-Marne',
  '95': "Val-d'Oise",
}

const PAGE_SIZE = 50

type SearchParams = Promise<{
  q?: string
  dep?: string
  rome?: string
  page?: string
  synced?: string
  error?: string
}>

function formatHeadcount(min: number | null, max: number | null): string {
  if (!min && !max) return '—'
  if (min && max) return `${min}–${max}`
  return String(min ?? max)
}

function buildHref(params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  )
  const s = qs.toString()
  return s ? `/companies?${s}` : '/companies'
}

export default async function CompaniesPage({ searchParams }: { searchParams: SearchParams }) {
  const { q, dep, rome, page: pageParam, synced, error } = await searchParams
  const page = Math.max(1, Number(pageParam ?? 1))

  const where: Prisma.CompanyWhereInput = {
    ...(q && { name: { contains: q, mode: 'insensitive' } }),
    ...(dep && { department: dep }),
    ...(rome && { romes: { has: rome } }),
  }

  const [companies, total, lastSync] = await Promise.all([
    prisma.company.findMany({
      where,
      orderBy: { hiringPotential: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.company.count({ where }),
    prisma.company.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
  ])
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  async function refresh() {
    'use server'
    let target: string
    try {
      const count = await syncCompanies()
      target = buildHref({ synced: String(count) })
    } catch (err) {
      target = buildHref({ error: err instanceof Error ? err.message : String(err) })
    }
    redirect(target)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">La Bonne Boîte</h2>
          <p className="text-sm text-gray-500 mt-1">
            Entreprises d&apos;Île-de-France susceptibles de recruter sur des métiers IT, selon France Travail.
            Idéal pour des candidatures spontanées.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {lastSync
              ? `Dernière actualisation : ${lastSync.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}`
              : 'Jamais actualisé'}
          </p>
        </div>
        <form action={refresh}>
          <button
            type="submit"
            className="bg-gray-900 text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Actualiser
          </button>
        </form>
      </div>

      {synced && (
        <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
          {synced} entreprises récupérées.
        </p>
      )}
      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
          Erreur : {error}
        </p>
      )}

      <form className="flex flex-wrap gap-3" action="/companies">
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher une entreprise…"
          className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-gray-400"
        />
        <select
          name="dep"
          defaultValue={dep ?? ''}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-gray-400"
        >
          <option value="">Tous les départements</option>
          {Object.entries(DEPARTMENTS).map(([code, label]) => (
            <option key={code} value={code}>
              {code} — {label}
            </option>
          ))}
        </select>
        <select
          name="rome"
          defaultValue={rome ?? ''}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-gray-400"
        >
          <option value="">Tous les métiers IT</option>
          {Object.entries(IT_ROMES).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="border border-gray-200 bg-white text-sm px-4 py-2 rounded-lg hover:bg-gray-100 cursor-pointer"
        >
          Filtrer
        </button>
      </form>

      <p className="text-sm text-gray-500">{total} entreprises</p>

      {companies.length > 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-gray-500 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2 font-medium">Entreprise</th>
                <th className="px-4 py-2 font-medium">Ville</th>
                <th className="px-4 py-2 font-medium">Effectif</th>
                <th className="px-4 py-2 font-medium">Métiers IT</th>
                <th className="px-4 py-2 font-medium text-right">Potentiel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {companies.map((c) => (
                <tr key={c.siret} className="hover:bg-gray-50">
                  <td className="px-4 py-2">
                    <a
                      href={`https://annuaire-entreprises.data.gouv.fr/etablissement/${c.siret}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-gray-900 hover:underline"
                    >
                      {c.name}
                    </a>
                    {c.nafLabel && <div className="text-xs text-gray-400">{c.nafLabel}</div>}
                  </td>
                  <td className="px-4 py-2 text-gray-600 whitespace-nowrap">
                    {c.city} <span className="text-gray-400">({c.postcode})</span>
                  </td>
                  <td className="px-4 py-2 text-gray-600 whitespace-nowrap">
                    {formatHeadcount(c.headcountMin, c.headcountMax)}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex flex-wrap gap-1">
                      {c.romes.map((r) => (
                        <span key={r} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                          {IT_ROMES[r] ?? r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <span className={c.isHighPotential ? 'font-semibold text-green-700' : 'text-gray-600'}>
                      {c.hiringPotential.toFixed(0)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-gray-500">
          Aucune entreprise. Clique sur « Actualiser » pour interroger La Bonne Boîte.
        </p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link href={buildHref({ q, dep, rome, page: String(page - 1) })} className="text-gray-600 hover:text-gray-900">
              ← Précédent
            </Link>
          )}
          <span className="text-gray-500">
            Page {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link href={buildHref({ q, dep, rome, page: String(page + 1) })} className="text-gray-600 hover:text-gray-900">
              Suivant →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
