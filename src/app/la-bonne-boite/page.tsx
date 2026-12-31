import Link from 'next/link'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { IT_ROMES, syncCompanies } from '@/lib/la-bonne-boite'
import { companyHref, normalizeCompanyName } from '@/lib/company'
import { parisDistrictTag, targetHref } from '@/lib/target'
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
const BASE_PATH = '/la-bonne-boite'

type SearchParams = Promise<{
  view?: string
  q?: string
  desc?: string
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
  return s ? `${BASE_PATH}?${s}` : BASE_PATH
}

const inputClass =
  'bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent'

export default async function LaBonneBoitePage({ searchParams }: { searchParams: SearchParams }) {
  const { view: viewParam, q, desc, dep, rome, page: pageParam, synced, error } = await searchParams
  const view = viewParam === 'marked' ? 'marked' : undefined
  const page = Math.max(1, Number(pageParam ?? 1))

  const where: Prisma.CompanyWhereInput = {
    ...(view === 'marked' && { markedAt: { not: null } }),
    ...(q && { name: { contains: q, mode: 'insensitive' } }),
    ...(desc && { nafLabel: { contains: desc, mode: 'insensitive' } }),
    ...(dep && { department: dep }),
    ...(rome && { romes: { has: rome } }),
  }

  const [companies, total, lastSync, employers, markedCount] = await Promise.all([
    prisma.company.findMany({
      where,
      orderBy: view === 'marked' ? { markedAt: 'desc' } : { hiringPotential: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.company.count({ where }),
    prisma.company.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
    prisma.job.groupBy({ by: ['company'], where: { company: { not: null } }, _count: { _all: true } }),
    prisma.company.count({ where: { markedAt: { not: null } } }),
  ])
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const employerByName = new Map(
    employers.map((e) => [normalizeCompanyName(e.company!), { name: e.company!, count: e._count._all }])
  )

  async function toggleMark(formData: FormData) {
    'use server'
    const siret = String(formData.get('siret'))
    const marked = formData.get('marked') === '1'
    await prisma.company.update({ where: { siret }, data: { markedAt: marked ? null : new Date() } })
    revalidatePath(BASE_PATH)
  }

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
          <h1 className="text-xl font-semibold">La Bonne Boîte</h1>
          <p className="text-sm text-muted mt-1">
            Entreprises d&apos;Île-de-France susceptibles de recruter sur des métiers IT, selon France Travail.
            Idéal pour des candidatures spontanées.
          </p>
          <p className="text-xs text-subtle mt-1">
            {lastSync
              ? `Dernière actualisation : ${lastSync.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}`
              : 'Jamais actualisé'}
          </p>
        </div>
        <form action={refresh}>
          <button
            type="submit"
            className="bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent transition-colors cursor-pointer whitespace-nowrap"
          >
            Actualiser
          </button>
        </form>
      </div>

      {synced && (
        <p className="text-sm text-emerald-300 bg-emerald-400/10 border border-emerald-400/30 rounded-md px-4 py-2">
          {synced} entreprises récupérées.
        </p>
      )}
      {error && (
        <p className="text-sm text-red-300 bg-red-400/10 border border-red-400/30 rounded-md px-4 py-2">
          Erreur : {error}
        </p>
      )}

      <div className="flex gap-1 border-b border-line">
        {[
          { value: undefined, label: 'Toutes' },
          { value: 'marked', label: `Marquées (${markedCount})` },
        ].map((tab) => (
          <Link
            key={tab.label}
            href={buildHref({ view: tab.value, q, desc, dep, rome })}
            className={`px-3 py-2 text-sm -mb-px border-b-2 transition-colors ${
              view === tab.value ? 'border-accent text-fg font-medium' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <form className="flex flex-wrap gap-2" action={BASE_PATH}>
        {view && <input type="hidden" name="view" value={view} />}
        <input name="q" defaultValue={q} placeholder="Rechercher une entreprise…" className={`flex-1 min-w-48 ${inputClass}`} />
        <input
          name="desc"
          defaultValue={desc}
          placeholder="Rechercher dans l'activité (ex : logiciel, conseil)…"
          className={`flex-1 min-w-48 ${inputClass}`}
        />
        <select name="dep" defaultValue={dep ?? ''} className={inputClass}>
          <option value="">Tous les départements</option>
          {Object.entries(DEPARTMENTS).map(([code, label]) => (
            <option key={code} value={code}>
              {code} — {label}
            </option>
          ))}
        </select>
        <select name="rome" defaultValue={rome ?? ''} className={inputClass}>
          <option value="">Tous les métiers IT</option>
          {Object.entries(IT_ROMES).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer">
          Filtrer
        </button>
      </form>

      <p className="text-sm text-muted">{total} entreprises</p>

      {companies.length > 0 ? (
        <div className="bg-panel border border-line rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-subtle border-b border-line">
              <tr>
                <th className="px-4 py-2.5 font-medium">Entreprise</th>
                <th className="px-4 py-2.5 font-medium">Ville</th>
                <th className="px-4 py-2.5 font-medium">Effectif</th>
                <th className="px-4 py-2.5 font-medium">Métiers IT</th>
                <th className="px-4 py-2.5 font-medium text-right">Potentiel</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {companies.map((c) => {
                const employer = employerByName.get(normalizeCompanyName(c.name))
                return (
                  <tr key={c.siret} className="hover:bg-raised/50">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://annuaire-entreprises.data.gouv.fr/etablissement/${c.siret}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-fg hover:text-accent hover:underline"
                        >
                          {c.name}
                        </a>
                        {employer && (
                          <Link
                            href={companyHref(employer.name)}
                            className="shrink-0 text-[11px] bg-accent/15 text-accent px-1.5 py-0.5 rounded hover:bg-accent/25"
                          >
                            {employer.count} offre{employer.count > 1 ? 's' : ''}
                          </Link>
                        )}
                      </div>
                      {c.nafLabel && <div className="text-xs text-subtle">{c.nafLabel}</div>}
                    </td>
                    <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                      {c.city} <span className="text-subtle">({c.postcode})</span>
                    </td>
                    <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                      {formatHeadcount(c.headcountMin, c.headcountMax)}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {c.romes.map((r) => (
                          <span key={r} className="text-xs bg-raised text-muted px-2 py-0.5 rounded">
                            {IT_ROMES[r] ?? r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">
                      <span className={c.isHighPotential ? 'font-semibold text-emerald-300' : 'text-muted'}>
                        {c.hiringPotential.toFixed(0)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={targetHref({ name: c.name, location: `${c.city} (${c.postcode})`, tags: parisDistrictTag(c.postcode) })}
                          className="text-xs px-2.5 py-1 rounded-md border whitespace-nowrap transition-colors border-line text-muted hover:text-fg hover:border-line-strong"
                        >
                          + À postuler
                        </Link>
                        <form action={toggleMark}>
                          <input type="hidden" name="siret" value={c.siret} />
                          <input type="hidden" name="marked" value={c.markedAt ? '1' : '0'} />
                          <button
                            type="submit"
                            title={c.markedAt ? 'Retirer la marque' : 'Marquer cette entreprise'}
                            className={`text-xs px-2.5 py-1 rounded-md border whitespace-nowrap transition-colors cursor-pointer ${
                              c.markedAt
                                ? 'bg-amber-400/15 text-amber-300 border-amber-400/40 hover:bg-amber-400/25'
                                : 'border-line text-muted hover:text-fg hover:border-line-strong'
                            }`}
                          >
                            {c.markedAt ? '★ Marquée' : '☆ Marquer'}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted">
          {view === 'marked'
            ? 'Aucune entreprise marquée. Utilise « ☆ Marquer » sur une ligne de l\'onglet Toutes.'
            : 'Aucune entreprise. Clique sur « Actualiser » pour interroger La Bonne Boîte.'}
        </p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <Link href={buildHref({ view, q, desc, dep, rome, page: String(page - 1) })} className="text-muted hover:text-fg">
              ← Précédent
            </Link>
          )}
          <span className="text-subtle tabular-nums">
            Page {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link href={buildHref({ view, q, desc, dep, rome, page: String(page + 1) })} className="text-muted hover:text-fg">
              Suivant →
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
