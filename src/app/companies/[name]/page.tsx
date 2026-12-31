import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { JobCard } from '@/components/JobCard'
import { normalizeCompanyName } from '@/lib/company'
import { parisDistrictTag, targetHref } from '@/lib/target'
import { IT_ROMES } from '@/lib/la-bonne-boite'
import { daysAgo } from '@/lib/time-ago'
import { deleteManualCompany } from '@/app/companies/actions'
import { ConfirmSubmit } from '@/components/cv/ConfirmSubmit'

export const dynamic = 'force-dynamic'

const RECENT_DAYS = 30

export default async function CompanyPage({ params }: { params: Promise<{ name: string }> }) {
  const name = decodeURIComponent((await params).name)

  const [jobs, lbbCompanies] = await Promise.all([
    prisma.job.findMany({
      where: { company: name },
      orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
      include: {
        source: { select: { name: true, type: true } },
        userStatus: { select: { status: true } },
      },
    }),
    prisma.company.findMany(),
  ])

  const normalized = normalizeCompanyName(name)
  const manual = await prisma.manualCompany.findUnique({ where: { normalizedName: normalized || name.toLowerCase() } })
  if (jobs.length === 0 && !manual) notFound()

  const establishments = lbbCompanies
    .filter((c) => normalizeCompanyName(c.name) === normalized)
    .sort((a, b) => b.hiringPotential - a.hiringPotential)

  const since = daysAgo(RECENT_DAYS).getTime()
  const recent = jobs.filter((j) => (j.publishedAt ?? j.createdAt).getTime() >= since)
  const older = jobs.filter((j) => (j.publishedAt ?? j.createdAt).getTime() < since)
  const locations = [...new Set(jobs.map((j) => j.location).filter(Boolean))]
  const stacks = Object.entries(
    jobs.flatMap((j) => j.stack).reduce<Record<string, number>>((acc, t) => ({ ...acc, [t]: (acc[t] ?? 0) + 1 }), {})
  ).sort((a, b) => b[1] - a[1])

  return (
    <div className="space-y-8">
      <div>
        <Link href="/companies" className="text-sm text-muted hover:text-fg">
          ← Entreprises
        </Link>
        <div className="flex items-center gap-3 mt-3">
          <h1 className="text-2xl font-semibold">{name}</h1>
          {manual && <span className="text-xs bg-accent-strong/20 text-accent px-2 py-0.5 rounded">Ajout manuel</span>}
          <Link
            href={targetHref({
              name,
              website: manual?.website,
              location: manual?.location ?? locations[0] ?? establishments[0]?.city,
              tags: parisDistrictTag(establishments[0]?.postcode),
            })}
            className="text-xs px-2.5 py-1 rounded-md border whitespace-nowrap transition-colors border-line text-muted hover:text-fg hover:border-line-strong"
          >
            + À postuler
          </Link>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted mt-2">
          <span>
            <span className="text-fg font-medium">{recent.length}</span> offre{recent.length > 1 ? 's' : ''} récente{recent.length > 1 ? 's' : ''}
          </span>
          <span>
            <span className="text-fg font-medium">{jobs.length}</span> au total
          </span>
          {locations.length > 0 && <span>{locations.slice(0, 4).join(' · ')}</span>}
        </div>
        {stacks.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {stacks.slice(0, 10).map(([tech, count]) => (
              <span key={tech} className="bg-raised text-muted text-xs px-2 py-0.5 rounded">
                {tech} <span className="text-subtle">×{count}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {manual && (
        <section className="bg-panel border border-line rounded-lg p-5 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-medium">Ajoutée manuellement le {manual.createdAt.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}</h2>
            <form action={deleteManualCompany.bind(null, manual.id)}>
              <ConfirmSubmit message={`Retirer l'ajout manuel de « ${manual.name} » ? Les offres collectées ne sont pas touchées.`} className="text-xs text-subtle hover:text-red-300 cursor-pointer">
                Supprimer l&apos;ajout manuel
              </ConfirmSubmit>
            </form>
          </div>
          {manual.location && <p className="text-muted">{manual.location}</p>}
          {manual.website && (
            <a href={manual.website} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline break-all">
              {manual.website.replace(/^https?:\/\//, '')}
            </a>
          )}
          {manual.note && <p className="text-fg/90 whitespace-pre-line">{manual.note}</p>}
        </section>
      )}

      {establishments.length > 0 && (
        <section className="bg-panel border border-line rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">La Bonne Boîte</h2>
            <span className="text-xs text-subtle">Susceptible de recruter en IT</span>
          </div>
          <ul className="divide-y divide-line">
            {establishments.map((e) => (
              <li key={e.siret} className="py-2 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <a
                    href={`https://annuaire-entreprises.data.gouv.fr/etablissement/${e.siret}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-fg hover:text-accent hover:underline"
                  >
                    {e.city} ({e.postcode})
                  </a>
                  <div className="text-xs text-subtle">
                    {[e.nafLabel, e.romes.map((r) => IT_ROMES[r] ?? r).join(', ')].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <span className={`tabular-nums shrink-0 ${e.isHighPotential ? 'text-emerald-300 font-semibold' : 'text-muted'}`}>
                  Potentiel {e.hiringPotential.toFixed(0)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted">
          Offres récentes <span className="text-subtle">— {RECENT_DAYS} derniers jours</span>
        </h2>
        {recent.length > 0 ? (
          <ul className="space-y-2">
            {recent.map((job) => (
              <li key={job.id}>
                <JobCard job={job} showCompany={false} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-subtle">Aucune offre récente.</p>
        )}
      </section>

      {older.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted">Offres passées</h2>
          <ul className="space-y-2">
            {older.map((job) => (
              <li key={job.id}>
                <JobCard job={job} showCompany={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
