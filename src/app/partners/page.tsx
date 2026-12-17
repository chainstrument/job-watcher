import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { PARTNER_CATEGORIES, isPartnerCategory } from '@/lib/partner'
import type { Partner, PartnerCategory, Prisma } from '@/generated/prisma/client'
import { AddPartnerButton } from '@/components/PartnerForm'
import { PartnerRow } from '@/components/PartnerRow'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ q?: string; category?: string }>

export default async function PartnersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const q = params.q?.trim()
  const category = params.category && isPartnerCategory(params.category) ? params.category : undefined

  const where: Prisma.PartnerWhereInput = {
    ...(q && { name: { contains: q, mode: 'insensitive' } }),
    ...(category && { category }),
  }
  const partners = await prisma.partner.findMany({ where, orderBy: { name: 'asc' } })

  const byCategory = new Map<PartnerCategory, Partner[]>()
  for (const p of partners) byCategory.set(p.category, [...(byCategory.get(p.category) ?? []), p])
  const sections = (Object.keys(PARTNER_CATEGORIES) as PartnerCategory[]).filter((c) => byCategory.has(c))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Partenaires</h1>
        <p className="text-sm text-muted mt-1">
          Les sites et organismes qui diffusent des offres d&apos;emploi. Liste de départ issue des{' '}
          <a
            href="https://mission-apprentissage.notion.site/Liste-des-partenaires-de-La-bonne-alternance-3e9aadb0170e41339bac486399ec4ac1"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            partenaires de La bonne alternance
          </a>
          , à compléter au fur et à mesure.
        </p>
      </div>
      <AddPartnerButton />

      <form className="flex flex-wrap gap-2" action="/partners">
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Rechercher un partenaire…"
          className="flex-1 min-w-60 bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
        />
        <select
          name="category"
          defaultValue={category ?? ''}
          className="bg-panel border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-accent"
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(PARTNER_CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer">
          Filtrer
        </button>
        {(q || category) && (
          <Link href="/partners" className="text-sm px-2 py-2 text-muted hover:text-fg">
            Réinitialiser
          </Link>
        )}
      </form>

      <p className="text-sm text-muted">
        {partners.length} partenaire{partners.length > 1 ? 's' : ''}
      </p>

      {sections.length === 0 ? (
        <p className="text-center py-16 text-muted">Aucun partenaire ne correspond.</p>
      ) : (
        sections.map((c) => {
          const list = byCategory.get(c)!
          return (
            <section key={c} className="space-y-2">
              <h2 className="text-sm font-medium text-muted">
                {PARTNER_CATEGORIES[c]} <span className="text-subtle tabular-nums">· {list.length}</span>
              </h2>
              <div className="bg-panel border border-line rounded-lg divide-y divide-line">
                {list.map((p) => (
                  <PartnerRow key={p.id} partner={p} />
                ))}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
