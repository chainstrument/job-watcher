import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getProfile } from '@/lib/cv/profile'
import { formatDate } from '@/lib/cv/format'
import { buttonClass, ghostButtonClass } from '@/components/cv/fields'
import type { Prisma } from '@/generated/prisma/client'

export const dynamic = 'force-dynamic'

export default async function LettersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim()
  const profile = await getProfile()
  const search: Prisma.CoverLetterWhereInput = q
    ? {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { company: { contains: q, mode: 'insensitive' } },
          { position: { contains: q, mode: 'insensitive' } },
        ],
      }
    : {}

  const [letters, templates] = await Promise.all([
    prisma.coverLetter.findMany({
      where: { profileId: profile.id, isTemplate: false, ...search },
      orderBy: { updatedAt: 'desc' },
      include: { application: { select: { status: true } }, job: { select: { id: true, title: true } } },
    }),
    prisma.coverLetter.findMany({ where: { profileId: profile.id, isTemplate: true }, orderBy: { title: 'asc' } }),
  ])

  return (
    <div className="space-y-5">
      <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-medium text-fg">Lettres types</h3>
          <Link href="/cv/lettres/new?template=1" className="text-sm text-accent hover:underline">+ Nouvelle lettre type</Link>
        </div>
        {templates.length === 0 ? (
          <p className="text-sm text-subtle">
            Écris une lettre type avec <code>{'{entreprise}'}</code>, <code>{'{poste}'}</code> et <code>{'{contact}'}</code> : chaque
            nouvelle lettre créée à partir d&apos;elle sera adaptée en quelques minutes.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {templates.map((t) => (
              <li key={t.id} className="py-2 flex flex-wrap items-center gap-3 text-sm">
                <Link href={`/cv/lettres/${t.id}`} className="flex-1 min-w-40 text-fg hover:text-accent hover:underline">{t.title}</Link>
                <span className="text-xs text-subtle">modifiée le {formatDate(t.updatedAt)}</span>
                <Link href={`/cv/lettres/new?from=${t.id}`} className={ghostButtonClass}>Utiliser</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-medium text-fg">Lettres de motivation</h3>
          <Link href="/cv/lettres/new" className={buttonClass}>+ Nouvelle lettre</Link>
        </div>
        <form className="flex gap-2" action="/cv/lettres">
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Rechercher par titre, entreprise ou poste…"
            className="flex-1 bg-canvas border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
          />
          <button type="submit" className={ghostButtonClass}>Rechercher</button>
        </form>
        {letters.length === 0 ? (
          <p className="text-sm text-subtle">{q ? 'Aucune lettre ne correspond.' : 'Aucune lettre pour le moment.'}</p>
        ) : (
          <ul className="divide-y divide-line">
            {letters.map((l) => (
              <li key={l.id} className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <div className="flex-1 min-w-48">
                  <Link href={`/cv/lettres/${l.id}`} className="text-fg hover:text-accent hover:underline">{l.title}</Link>
                  <p className="text-xs text-subtle">
                    {[l.company, l.position].filter(Boolean).join(' · ') || 'Destinataire non renseigné'}
                    {l.applicationId && ' · liée à une candidature'}
                  </p>
                </div>
                <span className="text-xs text-subtle">modifiée le {formatDate(l.updatedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
